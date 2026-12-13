import { useSyncExternalStore } from "react";
import { getState, mergeStates, onChange, parseState, replaceState } from "./store";

// ---------------------------------------------------------------------------
// Sync between devices with a personal code.
//
// The code (e.g. "K7QM-2XPA-9DTR") is the only key: whoever has it reads and
// writes that progress, so it should be treated like a password. It is hashed
// (SHA-256) before it is sent, so the server only ever sees the hash.
// Merging only ever adds (best scores, union of days), so two devices that
// studied offline both keep what they did.
// ---------------------------------------------------------------------------

const KEY = "omek.sync.v1";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I

export type SyncStatus = "off" | "idle" | "syncing" | "ok" | "error" | "unavailable";

interface SyncInfo {
  code: string | null;
  status: SyncStatus;
  lastSync: number | null;
  message: string;
}

function loadCode(): { code: string | null; lastSync: number | null } {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { code: typeof raw.code === "string" ? raw.code : null, lastSync: typeof raw.lastSync === "number" ? raw.lastSync : null };
  } catch {
    return { code: null, lastSync: null };
  }
}

const saved = loadCode();
let info: SyncInfo = { code: saved.code, status: saved.code ? "idle" : "off", lastSync: saved.lastSync, message: "" };
const listeners = new Set<() => void>();

function set(patch: Partial<SyncInfo>) {
  info = { ...info, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ code: info.code, lastSync: info.lastSync }));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useSync(): SyncInfo {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => info,
  );
}

export function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]);
  return `${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8, 12).join("")}`;
}

/** Accepts the code with or without dashes / spaces / lower case. */
export function normalizeCode(input: string): string | null {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== 12 || [...clean].some((c) => !ALPHABET.includes(c))) return null;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}`;
}

async function idOf(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`omek:${code}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

let busy = false;
let dirty = false; // local changes not yet uploaded
let lastId: string | null = null;
let applying = false; // our own merge is not a local edit to push back
let again = false;

/** Pulls the other devices' progress, merges it in, and pushes the result back. */
export async function syncNow(): Promise<boolean> {
  const code = info.code;
  if (!code) return false;
  if (busy) {
    again = true;
    return false;
  }
  busy = true;
  set({ status: "syncing", message: "" });
  try {
    const id = await idOf(code);
    const res = await fetch(`/api/sync?id=${id}`, { cache: "no-store" });
    if (res.status === 503) {
      set({ status: "unavailable", message: "האחסון בענן עוד לא מחובר לאתר." });
      return false;
    }
    lastId = id;
    let remote = null;
    if (res.ok) remote = parseState(await res.json());
    else if (res.status !== 404) throw new Error(String(res.status));
    // Read the local state only now, so an edit made while we were waiting is not lost.
    const merged = remote ? mergeStates(getState(), remote) : getState();
    if (JSON.stringify(merged) !== JSON.stringify(getState())) {
      applying = true;
      replaceState(merged);
      applying = false;
    }
    const put = await fetch(`/api/sync?id=${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(merged),
    });
    if (!put.ok) throw new Error(String(put.status));
    dirty = false;
    set({ status: "ok", lastSync: Date.now(), message: "" });
    return true;
  } catch {
    set({ status: "error", message: navigator.onLine ? "הסנכרון נכשל — ננסה שוב בהמשך." : "אין חיבור לאינטרנט — נסנכרן כשיחזור." });
    return false;
  } finally {
    busy = false;
    if (again) {
      again = false;
      void syncNow();
    }
  }
}

/** Starts syncing this device with `code` (a new one, or one from another device). */
export async function connect(code: string): Promise<boolean> {
  set({ code, status: "idle", lastSync: null });
  return syncNow();
}

export function disconnect() {
  lastId = null;
  set({ code: null, status: "off", lastSync: null, message: "" });
}

// Push local changes a moment after they happen; pull again when the app comes back to the foreground.
let timer: ReturnType<typeof setTimeout> | undefined;
export function startSync() {
  onChange(() => {
    if (!info.code || applying) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 2500); // a sync already running queues another one
  });
  const pull = () => {
    if (info.code && document.visibilityState === "visible") void syncNow();
  };
  // Leaving the app (switching apps, locking the phone): upload what is pending right away.
  const flush = () => {
    if (document.visibilityState !== "hidden" || !info.code || !dirty || !lastId) return;
    clearTimeout(timer);
    try {
      void fetch(`/api/sync?id=${lastId}`, {
        method: "PUT",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(getState()),
      });
      dirty = false;
    } catch {
      /* the next visit will sync */
    }
  };
  document.addEventListener("visibilitychange", pull);
  document.addEventListener("visibilitychange", flush);
  window.addEventListener("online", pull);
  pull();
}
