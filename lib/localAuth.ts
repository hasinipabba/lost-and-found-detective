import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { AuthUser } from "./session";

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_PATH = path.join(DATA_DIR, "users.runtime.json");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LocalAccount {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface UsersStore {
  accounts: LocalAccount[];
}

export type LocalAuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; status: number; error: string; notFound?: boolean };

const isolatedUsers = new AsyncLocalStorage<{ data: UsersStore }>();

/**
 * Runs an operation with an isolated in-memory local-auth store (for tests).
 */
export function withIsolatedLocalAuth<T>(run: () => T): T {
  return isolatedUsers.run({ data: { accounts: [] } }, run);
}

/**
 * Normalizes and validates an email address for local auth.
 */
export function normalizeAuthEmail(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

function hashPassword(password: string, saltHex?: string): string {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function readUsersStore(): UsersStore {
  const isolated = isolatedUsers.getStore();
  if (isolated) return structuredClone(isolated.data);

  if (!fs.existsSync(USERS_PATH)) {
    return { accounts: [] };
  }
  try {
    const raw = fs.readFileSync(USERS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<UsersStore>;
    return { accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [] };
  } catch {
    return { accounts: [] };
  }
}

function writeUsersStore(store: UsersStore): void {
  const isolated = isolatedUsers.getStore();
  if (isolated) {
    isolated.data = structuredClone(store);
    return;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(USERS_PATH, JSON.stringify(store, null, 2), "utf-8");
}

function toAuthUser(account: LocalAccount): AuthUser {
  return {
    id: account.id,
    email: account.email,
    provider: "local_fallback",
  };
}

/**
 * Creates a password-protected local user account in data/users.runtime.json.
 */
export function createLocalAccount(email: string, password: string): LocalAuthResult {
  const normalized = normalizeAuthEmail(email);
  if (!normalized) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }
  if (password.length < 6 || password.length > 256) {
    return { ok: false, status: 400, error: "Password must be between 6 and 256 characters." };
  }

  const store = readUsersStore();
  if (store.accounts.some((acc) => acc.email === normalized)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists. Sign in instead.",
    };
  }

  const account: LocalAccount = {
    id: `local-${crypto.randomUUID()}`,
    email: normalized,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  store.accounts.push(account);
  writeUsersStore(store);

  return { ok: true, user: toAuthUser(account) };
}

/**
 * Authenticates an email and password against the local account store.
 */
export function authenticateLocalAccount(email: string, password: string): LocalAuthResult {
  const normalized = normalizeAuthEmail(email);
  if (!normalized) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }
  if (password.length < 6 || password.length > 256) {
    return { ok: false, status: 400, error: "Password must be between 6 and 256 characters." };
  }

  const store = readUsersStore();
  const account = store.accounts.find((acc) => acc.email === normalized);
  if (!account) {
    return {
      ok: false,
      status: 401,
      error: "No local account found for this email. Switch to Create Account to register.",
      notFound: true,
    };
  }

  if (!verifyPassword(password, account.passwordHash)) {
    return { ok: false, status: 401, error: "Invalid email or password." };
  }

  return { ok: true, user: toAuthUser(account) };
}
