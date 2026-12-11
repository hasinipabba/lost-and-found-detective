import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import fs from "fs";
import path from "path";
import { getSeedData } from "./seed";
import { AgentLog, AgentName, StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const isolatedStore = new AsyncLocalStorage<{ data: StoreData }>();

export function withDemoStore<T>(run: () => T): T {
  return isolatedStore.run({ data: getSeedData() }, run);
}

function ensureStoreFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = getSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), "utf-8");
  }
}

interface RemoteSnapshot {
  revision: number;
  document: StoreData;
}

function remoteStorage() {
  if (process.env.VERCEL !== "1" && process.env.LFD_STORE_BACKEND !== "supabase") return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) throw new Error("Persistent report storage is not configured.");
  const endpoint = new URL("/rest/v1/lfd_store", url);
  const headers = {
    apikey: key,
    "Content-Type": "application/json",
    ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
  };
  return { endpoint, headers };
}

async function readRemote(store: NonNullable<ReturnType<typeof remoteStorage>>): Promise<RemoteSnapshot> {
  const endpoint = new URL(store.endpoint);
  endpoint.search = "id=eq.main&select=revision,document";
  const response = await fetch(endpoint, { headers: store.headers, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Supabase report storage could not be read.");
  const [current] = await response.json() as RemoteSnapshot[];
  if (current) return current;

  const seed = await fetch(store.endpoint, {
    method: "POST",
    headers: { ...store.headers, Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ id: "main", revision: 0, document: getSeedData() }),
    signal: AbortSignal.timeout(8000),
  });
  if (!seed.ok) throw new Error("Supabase report storage could not be initialized.");
  const retry = await fetch(endpoint, { headers: store.headers, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!retry.ok) throw new Error("Supabase report storage could not be read.");
  const [initialized] = await retry.json() as RemoteSnapshot[];
  if (!initialized) throw new Error("Supabase report storage did not initialize.");
  return initialized;
}

function readLocalStore(): StoreData {
  ensureStoreFile();
  return JSON.parse(fs.readFileSync(STORE_PATH, "utf-8")) as StoreData;
}

export async function readAgentLogs(): Promise<AgentLog[]> {
  const isolated = isolatedStore.getStore();
  if (isolated) return structuredClone(isolated.data.logs);
  const storage = remoteStorage();
  if (!storage) return readLocalStore().logs;
  const endpoint = new URL("lfd_agent_logs", storage.endpoint);
  endpoint.search = "select=id,timestamp,agent,message&order=timestamp.desc&limit=250";
  const response = await fetch(endpoint, { headers: storage.headers, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Agent activity could not be loaded.");
  return await response.json() as AgentLog[];
}

export async function readStore(): Promise<StoreData> {
  const isolated = isolatedStore.getStore();
  if (isolated) return structuredClone(isolated.data);
  const store = remoteStorage();
  return store ? (await readRemote(store)).document : readLocalStore();
}

/** Mutators must be synchronous and free of side effects because conflicts are retried. */
export async function updateStore<T>(mutator: (data: StoreData) => T): Promise<T> {
  const isolated = isolatedStore.getStore();
  if (isolated) {
    const data = structuredClone(isolated.data);
    const result = mutator(data);
    isolated.data = data;
    return result;
  }

  const store = remoteStorage();
  if (!store) {
    const data = readLocalStore();
    const result = mutator(data);
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
    return result;
  }

  for (let attempt = 0; attempt < 10; attempt++) {
    const { revision, document } = await readRemote(store);
    const result = mutator(document);
    const endpoint = new URL(store.endpoint);
    endpoint.searchParams.set("id", "eq.main");
    endpoint.searchParams.set("revision", "eq." + revision);
    endpoint.searchParams.set("select", "revision");
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { ...store.headers, Prefer: "return=representation" },
      body: JSON.stringify({ revision: revision + 1, document }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Supabase report storage could not be updated.");
    if ((await response.json() as RemoteSnapshot[]).length > 0) return result;
    await new Promise((resolve) => setTimeout(resolve, 10 + Math.random() * (attempt + 1) * 15));
  }
  throw new Error("Supabase report storage is busy. Please retry.");
}

/**
 * Appends a structured agent activity log entry.
 * Every agent must call this for every meaningful step.
 */
export async function logAgent(agent: AgentName, message: string): Promise<AgentLog> {
  const entry: AgentLog = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    agent,
    message,
  };
  if (!isolatedStore.getStore()) {
    try {
      const storage = remoteStorage();
      if (storage) {
        const response = await fetch(new URL("lfd_agent_logs", storage.endpoint), {
          method: "POST",
          headers: { ...storage.headers, Prefer: "return=minimal" },
          body: JSON.stringify(entry),
          signal: AbortSignal.timeout(2500),
        });
        if (!response.ok) console.error("Agent log write failed", response.status);
        return entry;
      }
    } catch {
      console.error("Agent log write failed");
      return entry;
    }
  }

  await updateStore((store) => {
    store.logs.unshift(entry); // newest first for live activity drawer
    if (store.logs.length > 250) {
      store.logs = store.logs.slice(0, 250);
    }
  });
  return entry;
}
