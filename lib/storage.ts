import { AsyncLocalStorage } from "node:async_hooks";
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

/**
 * Reads the entire JSON store synchronously. Initializes with seed data if absent.
 */
export function readStore(): StoreData {
  const isolated = isolatedStore.getStore();
  if (isolated) return structuredClone(isolated.data);
  ensureStoreFile();
  const raw = fs.readFileSync(STORE_PATH, "utf-8");
  return JSON.parse(raw) as StoreData;
}

/**
 * Writes the entire JSON store synchronously.
 */
export function writeStore(data: StoreData): void {
  const isolated = isolatedStore.getStore();
  if (isolated) {
    isolated.data = structuredClone(data);
    return;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

/**
 * Atomically mutates the store in a single synchronous read-modify-write cycle.
 */
export function updateStore<T>(mutator: (data: StoreData) => T): T {
  const data = readStore();
  const result = mutator(data);
  writeStore(data);
  return result;
}

/**
 * Resets the store back to the initial 12 lost / 12 found seed dataset.
 */
export function resetStore(): StoreData {
  const seed = getSeedData();
  writeStore(seed);
  return seed;
}

/**
 * Appends a structured agent activity log entry.
 * Every agent must call this for every meaningful step.
 */
export function logAgent(agent: AgentName, message: string): AgentLog {
  const entry: AgentLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    agent,
    message,
  };
  updateStore((store) => {
    store.logs.unshift(entry); // newest first for live activity drawer
    if (store.logs.length > 250) {
      store.logs = store.logs.slice(0, 250);
    }
  });
  return entry;
}
