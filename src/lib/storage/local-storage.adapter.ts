import { createWebStorageAdapter } from "./web-storage.adapter";

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const localStorageAdapter = createWebStorageAdapter(getLocalStorage);
