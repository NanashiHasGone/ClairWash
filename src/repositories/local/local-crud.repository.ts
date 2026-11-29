import { z } from "zod";
import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { emitDataChanged } from "@/lib/storage/storage-events";
import type { StorageKey } from "@/lib/storage/storage-keys";
import type { StorageAdapter } from "@/lib/storage/storage.adapter";
import type { CrudRepository } from "../interfaces/crud.repository";

export interface LocalRepositoryConfig<T extends { id: string }> {
  key: StorageKey;
  adapter: StorageAdapter;
  schema: z.ZodType<T>;
}

export function createLocalRepository<T extends { id: string }>(
  config: LocalRepositoryConfig<T>,
): CrudRepository<T> {
  const readCollection = (): Result<T[]> => {
    const readResult = config.adapter.read<unknown>(config.key);

    if (!readResult.ok) {
      return err(readResult.error);
    }

    if (readResult.value === null) {
      return ok([]);
    }

    const parsed = z.array(config.schema).safeParse(readResult.value);

    if (!parsed.success) {
      return err(
        createError("STORAGE_CORRUPT", "Data tersimpan tidak sesuai format."),
      );
    }

    return ok(parsed.data);
  };

  const writeCollection = (entities: T[]): Result<void> => {
    const parsed = z.array(config.schema).safeParse(entities);

    if (!parsed.success) {
      return err(createError("VALIDATION_FAILED", "Data tidak valid."));
    }

    const writeResult = config.adapter.write(config.key, parsed.data);

    if (!writeResult.ok) {
      return err(writeResult.error);
    }

    emitDataChanged();
    return ok(undefined);
  };

  return {
    getAll: readCollection,

    getById(id: string): Result<T | null> {
      const readResult = readCollection();

      if (!readResult.ok) {
        return err(readResult.error);
      }

      return ok(readResult.value.find((entity) => entity.id === id) ?? null);
    },

    create(entity: T): Result<T> {
      const readResult = readCollection();

      if (!readResult.ok) {
        return err(readResult.error);
      }

      if (readResult.value.some((existing) => existing.id === entity.id)) {
        return err(createError("CONFLICT", "Data dengan ID ini sudah ada."));
      }

      const writeResult = writeCollection([...readResult.value, entity]);

      if (!writeResult.ok) {
        return err(writeResult.error);
      }

      return ok(entity);
    },

    update(entity: T): Result<T> {
      const readResult = readCollection();

      if (!readResult.ok) {
        return err(readResult.error);
      }

      const index = readResult.value.findIndex((item) => item.id === entity.id);

      if (index === -1) {
        return err(createError("NOT_FOUND", "Data yang diubah tidak ditemukan."));
      }

      const next = [...readResult.value];
      next[index] = entity;

      const writeResult = writeCollection(next);

      if (!writeResult.ok) {
        return err(writeResult.error);
      }

      return ok(entity);
    },

    remove(id: string): Result<void> {
      const readResult = readCollection();

      if (!readResult.ok) {
        return err(readResult.error);
      }

      const next = readResult.value.filter((entity) => entity.id !== id);

      if (next.length === readResult.value.length) {
        return err(createError("NOT_FOUND", "Data yang dihapus tidak ditemukan."));
      }

      return writeCollection(next);
    },

    replaceAll(entities: T[]): Result<void> {
      return writeCollection(entities);
    },
  };
}
