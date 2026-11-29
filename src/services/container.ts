import { localStorageAdapter } from "@/lib/storage/local-storage.adapter";
import type { StorageAdapter } from "@/lib/storage/storage.adapter";
import type { Repositories } from "@/repositories/interfaces";
import { createRepositories } from "@/repositories/repository.factory";

export interface ServiceContainer {
  repositories: Repositories;
}

export function createContainer(
  adapter: StorageAdapter = localStorageAdapter,
): ServiceContainer {
  return {
    repositories: createRepositories(adapter),
  };
}

export function createDefaultContainer(): ServiceContainer {
  return createContainer();
}
