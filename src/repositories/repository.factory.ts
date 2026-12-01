import { localStorageAdapter } from "@/lib/storage/local-storage.adapter";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import type { StorageAdapter } from "@/lib/storage/storage.adapter";
import * as schemas from "@/schemas/entities";
import { createLocalRepository } from "./local/local-crud.repository";
import type { Repositories } from "./interfaces";

export function createRepositories(
  adapter: StorageAdapter = localStorageAdapter,
): Repositories {
  return {
    users: createLocalRepository({
      key: STORAGE_KEYS.users,
      adapter,
      schema: schemas.userSchema,
    }),
    credentials: createLocalRepository({
      key: STORAGE_KEYS.credentials,
      adapter,
      schema: schemas.credentialsSchema,
    }),
    partners: createLocalRepository({
      key: STORAGE_KEYS.partners,
      adapter,
      schema: schemas.partnerSchema,
    }),
    services: createLocalRepository({
      key: STORAGE_KEYS.services,
      adapter,
      schema: schemas.laundryServiceSchema,
    }),
    addresses: createLocalRepository({
      key: STORAGE_KEYS.addresses,
      adapter,
      schema: schemas.addressSchema,
    }),
    orders: createLocalRepository({
      key: STORAGE_KEYS.orders,
      adapter,
      schema: schemas.orderSchema,
    }),
    orderHistory: createLocalRepository({
      key: STORAGE_KEYS.orderHistory,
      adapter,
      schema: schemas.orderStatusHistorySchema,
    }),
    orderAdjustments: createLocalRepository({
      key: STORAGE_KEYS.orderAdjustments,
      adapter,
      schema: schemas.orderAdjustmentSchema,
    }),
    payments: createLocalRepository({
      key: STORAGE_KEYS.payments,
      adapter,
      schema: schemas.paymentSchema,
    }),
    notifications: createLocalRepository({
      key: STORAGE_KEYS.notifications,
      adapter,
      schema: schemas.notificationSchema,
    }),
    settings: createLocalRepository({
      key: STORAGE_KEYS.settings,
      adapter,
      schema: schemas.platformSettingsSchema,
    }),
    meta: createLocalRepository({
      key: STORAGE_KEYS.meta,
      adapter,
      schema: schemas.appMetaSchema,
    }),
  };
}
