import type { Result } from "@/lib/result";

export interface CrudRepository<T extends { id: string }> {
  getAll(): Result<T[]>;
  getById(id: string): Result<T | null>;
  create(entity: T): Result<T>;
  update(entity: T): Result<T>;
  remove(id: string): Result<void>;
  replaceAll(entities: T[]): Result<void>;
}
