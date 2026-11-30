import { describe, expect, it } from "vitest";
import { buildSeedData, seedIfNeeded } from "@/data/seed";
import { validateDataIntegrity } from "@/lib/data-integrity";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { SCHEMA_VERSION } from "@/lib/storage/storage-migration";
import { createContainer } from "./container";
import { collectData } from "./order.service";
import { migrateLegacyData } from "./migration.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: { ok: true; value: T } | { ok: false; error: { message: string } }): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

describe("schema migration", () => {
  it("memigrasikan data versi 1 tanpa menghapus pesanan", async () => {
    const data = await buildSeedData(seedTime);
    const initial: Record<string, unknown> = {
      [STORAGE_KEYS.users]: data.users,
      [STORAGE_KEYS.credentials]: data.credentials,
      [STORAGE_KEYS.partners]: data.partners,
      [STORAGE_KEYS.services]: data.services,
      [STORAGE_KEYS.addresses]: data.addresses,
      [STORAGE_KEYS.orders]: data.orders,
      [STORAGE_KEYS.orderHistory]: data.orderHistory,
      [STORAGE_KEYS.payments]: data.payments.map((payment) =>
        Object.fromEntries(
          Object.entries(payment).filter(([key]) => key !== "kind"),
        ),
      ),
      [STORAGE_KEYS.notifications]: data.notifications,
      [STORAGE_KEYS.settings]: [data.settings],
      [STORAGE_KEYS.meta]: [{ ...data.meta, schemaVersion: 1 }],
    };
    const container = createContainer(createMemoryStorageAdapter(initial));

    expect(unwrap(await seedIfNeeded(container, { now: seedTime }))).toBe(true);

    const migrated = unwrap(collectData(container));
    expect(migrated.meta.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.orders.map((order) => order.orderCode)).toEqual(
      data.orders.map((order) => order.orderCode),
    );
    expect(migrated.payments).toHaveLength(data.payments.length);
    expect(migrated.payments.every((payment) => payment.kind === "initial")).toBe(
      true,
    );
    expect(migrated.orderAdjustments).toEqual([]);
    expect(validateDataIntegrity(migrated).ok).toBe(true);
  });

  it("menolak versi skema yang tidak dikenal", async () => {
    const container = createContainer(createMemoryStorageAdapter());
    unwrap(await seedIfNeeded(container, { now: seedTime }));
    const meta = unwrap(container.repositories.meta.getById("meta"));

    if (!meta) {
      throw new Error("Meta tidak ditemukan.");
    }

    unwrap(
      container.repositories.meta.update({ ...meta, schemaVersion: 99 }),
    );

    const result = migrateLegacyData(container);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("DATA_INTEGRITY");
    }
  });
});
