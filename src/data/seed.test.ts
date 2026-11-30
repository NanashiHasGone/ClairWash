import { describe, expect, it } from "vitest";
import { validateDataIntegrity } from "@/lib/data-integrity";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { SCHEMA_VERSION } from "@/lib/storage/storage-migration";
import { createContainer } from "@/services/container";
import { buildSeedData, resetDemoData, seedIfNeeded } from "./seed";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: { ok: true; value: T } | { ok: false; error: { message: string } }): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

describe("Lampiran A seed data", () => {
  it("menghasilkan angka acuan yang ditetapkan", async () => {
    const data = await buildSeedData(seedTime);
    const customers = data.users.filter((user) => user.role === "customer");
    const activePartners = data.partners.filter((partner) => partner.isActive);
    const statusCounts = data.orders.reduce<Record<string, number>>(
      (counts, order) => {
        counts[order.status] = (counts[order.status] ?? 0) + 1;
        return counts;
      },
      {},
    );
    const paymentCounts = data.payments.reduce<Record<string, number>>(
      (counts, payment) => {
        counts[payment.status] = (counts[payment.status] ?? 0) + 1;
        return counts;
      },
      {},
    );
    const completed = data.orders.find((order) => order.status === "completed");
    const minimumPrices = data.partners.map((partner) =>
      Math.min(
        ...data.services
          .filter((service) => service.partnerId === partner.id)
          .map((service) => service.pricePerKg),
      ),
    );

    expect(customers).toHaveLength(3);
    expect(activePartners).toHaveLength(3);
    expect(data.orders).toHaveLength(5);
    expect(statusCounts).toEqual({
      completed: 1,
      washing: 1,
      awaiting_customer_pickup: 1,
      pending_partner_confirmation: 1,
      rejected: 1,
    });
    expect(paymentCounts).toEqual({ paid: 2, unpaid: 2, refunded: 1 });
    expect(minimumPrices).toEqual([4_000, 6_000, 3_500]);
    expect(completed?.laundrySubtotal).toBe(28_000);
    expect(completed?.deliveryFee).toBe(10_000);
    expect(completed?.totalPrice).toBe(38_000);
    expect(completed?.commissionAmount).toBe(2_800);
    expect(completed?.partnerNetAmount).toBe(25_200);
    expect(completed?.billableWeightKg).toBe(4);
    expect(data.meta.schemaVersion).toBe(SCHEMA_VERSION);
    expect(data.orderAdjustments).toEqual([]);
    expect(data.payments.every((payment) => payment.kind === "initial")).toBe(
      true,
    );
    expect(
      data.orders.every(
        (order) =>
          order.actualWeightKg === undefined &&
          order.weightVerifiedAt === undefined,
      ),
    ).toBe(true);

    const integrity = validateDataIntegrity(data);
    expect(integrity.ok).toBe(true);
  });

  it("idempoten dan tidak menimpa data yang sudah ada", async () => {
    const container = createContainer(createMemoryStorageAdapter());
    const first = await seedIfNeeded(container, { now: seedTime });
    const original = unwrap(container.repositories.users.getAll());
    const edited = { ...original[0], fullName: "Perubahan Manual" };

    expect(unwrap(first)).toBe(true);
    expect(container.repositories.users.update(edited).ok).toBe(true);

    const second = await seedIfNeeded(container, { now: seedTime });

    expect(unwrap(second)).toBe(false);
    expect(unwrap(container.repositories.users.getAll())[0].fullName).toBe(
      "Perubahan Manual",
    );
  });

  it("mendukung reset data demo", async () => {
    const container = createContainer(createMemoryStorageAdapter());

    unwrap(await seedIfNeeded(container, { now: seedTime }));
    const edited = {
      ...unwrap(container.repositories.users.getAll())[0],
      fullName: "Perubahan Manual",
    };
    expect(container.repositories.users.update(edited).ok).toBe(true);

    const reset = await resetDemoData(container, { now: seedTime });

    expect(unwrap(reset)).toBe(true);
    expect(unwrap(container.repositories.users.getAll())[0].fullName).toBe(
      "Rani Pratiwi",
    );
  });
});
