import { validateDataIntegrity } from "@/lib/data-integrity";
import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { META_ID, SCHEMA_VERSION } from "@/lib/storage/storage-migration";
import type { ClairWashData } from "@/types/entities";
import type { ServiceContainer } from "./container";
import { collectData } from "./order.service";

export function migrateLegacyData(container: ServiceContainer): Result<boolean> {
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const data = dataResult.value;

  if (data.meta.schemaVersion === SCHEMA_VERSION) {
    return ok(false);
  }

  if (data.meta.schemaVersion !== 1) {
    return err(
      createError("DATA_INTEGRITY", "Versi skema data tidak dapat dimigrasikan."),
    );
  }

  const migrated: ClairWashData = {
    ...data,
    meta: { ...data.meta, id: META_ID, schemaVersion: SCHEMA_VERSION },
  };
  const integrity = validateDataIntegrity(migrated);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data lama tidak konsisten.",
      ),
    );
  }

  const writes: Result<unknown>[] = [
    container.repositories.orderAdjustments.replaceAll(
      migrated.orderAdjustments,
    ),
    container.repositories.payments.replaceAll(migrated.payments),
    container.repositories.meta.replaceAll([migrated.meta]),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok(true);
}
