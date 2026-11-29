import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSeedData, seedIfNeeded } from "@/data/seed";
import { createLocalRepository } from "@/repositories/local/local-crud.repository";
import { userSchema } from "@/schemas/entities";
import { createContainer } from "@/services/container";
import type { AppError } from "@/lib/errors";
import type { Result } from "@/lib/result";
import type { User } from "@/types/entities";
import { localStorageAdapter } from "./local-storage.adapter";
import { createMemoryStorageAdapter } from "./memory-storage.adapter";
import { subscribeDataChanged } from "./storage-events";
import { STORAGE_KEYS } from "./storage-keys";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("storage adapters and repositories", () => {
  it("menjalankan CRUD dan memancarkan event saat menulis", async () => {
    const data = await buildSeedData(seedTime);
    const adapter = createMemoryStorageAdapter();
    const repository = createLocalRepository({
      key: STORAGE_KEYS.users,
      adapter,
      schema: userSchema,
    });
    const listener = vi.fn();
    const unsubscribe = subscribeDataChanged(listener);
    const user = data.users[0];

    expect(repository.create(user).ok).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(unwrap(repository.getById(user.id))?.fullName).toBe(user.fullName);

    const updated: User = { ...user, fullName: "Nama Baru" };
    expect(repository.update(updated).ok).toBe(true);
    expect(unwrap(repository.getAll())[0].fullName).toBe("Nama Baru");

    expect(repository.remove(user.id).ok).toBe(true);
    expect(unwrap(repository.getAll())).toEqual([]);

    expect(repository.create(user).ok).toBe(true);
    expect(repository.create(user).ok).toBe(false);
    unsubscribe();
  });

  it("menolak entitas yang tidak valid", async () => {
    const data = await buildSeedData(seedTime);
    const adapter = createMemoryStorageAdapter();
    const repository = createLocalRepository({
      key: STORAGE_KEYS.users,
      adapter,
      schema: userSchema,
    });

    const invalid = { ...data.users[0], email: "bukan-email" } as User;
    const result = repository.create(invalid);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("mengembalikan error spesifik untuk JSON rusak", () => {
    const adapter = createMemoryStorageAdapter({
      [STORAGE_KEYS.users]: "{json rusak",
    });
    const result = adapter.read<unknown>(STORAGE_KEYS.users);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });

  it("mengisi ulang seed ketika koleksi rusak", async () => {
    const adapter = createMemoryStorageAdapter({
      [STORAGE_KEYS.users]: "{json rusak",
    });
    const container = createContainer(adapter);

    const result = await seedIfNeeded(container, { now: seedTime });

    expect(result.ok).toBe(true);
    expect(unwrap(container.repositories.users.getAll())).toHaveLength(7);
  });

  it("menangani kuota penuh dan SSR pada adapter lokal", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (key === "quota") {
            throw new DOMException("penuh", "QuotaExceededError");
          }
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
      addEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });

    const quotaResult = localStorageAdapter.write("quota", { value: 1 });
    expect(quotaResult.ok).toBe(false);
    if (!quotaResult.ok) {
      expect(quotaResult.error.code).toBe("STORAGE_QUOTA");
    }

    vi.unstubAllGlobals();
    const ssrResult = localStorageAdapter.read("anything");
    expect(ssrResult.ok).toBe(false);
    if (!ssrResult.ok) {
      expect(ssrResult.error.code).toBe("STORAGE_UNAVAILABLE");
    }
  });
});
