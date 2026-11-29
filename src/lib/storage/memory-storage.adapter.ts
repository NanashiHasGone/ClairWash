import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import type { StorageAdapter } from "./storage.adapter";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createMemoryStorageAdapter(
  initial: Record<string, unknown> = {},
): StorageAdapter {
  const store = new Map<string, string>();

  for (const [key, value] of Object.entries(initial)) {
    store.set(key, typeof value === "string" ? value : JSON.stringify(value));
  }

  return {
    read<T>(key: string): Result<T | null> {
      const raw = store.get(key);

      if (raw === undefined) {
        return ok(null);
      }

      try {
        return ok(JSON.parse(raw) as T);
      } catch (cause) {
        return err(createError("STORAGE_CORRUPT", undefined, cause));
      }
    },

    write<T>(key: string, value: T): Result<void> {
      store.set(key, JSON.stringify(clone(value)));
      return ok(undefined);
    },

    remove(key: string): Result<void> {
      store.delete(key);
      return ok(undefined);
    },
  };
}
