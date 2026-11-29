import { createWebStorageAdapter } from "./web-storage.adapter";

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const sessionStorageAdapter = createWebStorageAdapter(getSessionStorage);
