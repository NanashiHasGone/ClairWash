import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import type { StorageAdapter } from "./storage.adapter";

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch (cause) {
    void cause;
    return null;
  }
}

function unavailable<T>(cause?: unknown): Result<T, AppError> {
  return err(createError("STORAGE_UNAVAILABLE", undefined, cause));
}

export const localStorageAdapter: StorageAdapter = {
  read<T>(key: string): Result<T | null, AppError> {
    const store = getLocalStorage();

    if (!store) {
      return unavailable();
    }

    try {
      const raw = store.getItem(key);

      if (raw === null) {
        return ok(null);
      }

      return ok(JSON.parse(raw) as T);
    } catch (cause) {
      if (cause instanceof SyntaxError) {
        return err(createError("STORAGE_CORRUPT", undefined, cause));
      }
      return unavailable(cause);
    }
  },

  write<T>(key: string, value: T): Result<void, AppError> {
    const store = getLocalStorage();

    if (!store) {
      return unavailable();
    }

    try {
      store.setItem(key, JSON.stringify(value));
      return ok(undefined);
    } catch (cause) {
      const isQuota =
        cause instanceof DOMException &&
        (cause.name === "QuotaExceededError" ||
          cause.name === "NS_ERROR_DOM_QUOTA_REACHED");

      if (isQuota) {
        return err(createError("STORAGE_QUOTA", undefined, cause));
      }
      return unavailable(cause);
    }
  },

  remove(key: string): Result<void, AppError> {
    const store = getLocalStorage();

    if (!store) {
      return unavailable();
    }

    try {
      store.removeItem(key);
      return ok(undefined);
    } catch (cause) {
      return unavailable(cause);
    }
  },
};
