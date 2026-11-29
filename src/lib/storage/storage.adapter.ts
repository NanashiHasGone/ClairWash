import type { AppError } from "@/lib/errors";
import type { Result } from "@/lib/result";

export interface StorageAdapter {
  read<T>(key: string): Result<T | null, AppError>;
  write<T>(key: string, value: T): Result<void, AppError>;
  remove(key: string): Result<void, AppError>;
}
