import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const get = () => window.location.hash.replace(/^#/, "") || "/";

/** Current hash path as a plain string (safe to use in dependency arrays). */
export function useHash(): string {
  return useSyncExternalStore(subscribe, get);
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function parse(hash: string): string[] {
  return hash.split("?")[0].split("/").filter(Boolean);
}
