import { nowIso } from "@/lib/utils/date";
import type { AppMeta } from "@/types/entities";

export const SCHEMA_VERSION = 2;
export const META_ID = "meta";
export const SETTINGS_ID = "settings";

export function createAppMeta(now: Date, orderCounter: number): AppMeta {
  return {
    id: META_ID,
    schemaVersion: SCHEMA_VERSION,
    seededAt: nowIso(now),
    orderCounter,
  };
}

export function isMetaCurrent(meta: AppMeta | null): boolean {
  return meta !== null && meta.schemaVersion === SCHEMA_VERSION;
}
