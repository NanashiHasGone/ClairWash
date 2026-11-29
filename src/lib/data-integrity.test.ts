import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import type { ClairWashData } from "@/types/entities";
import { validateDataIntegrity } from "./data-integrity";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function clone(data: ClairWashData): ClairWashData {
  return JSON.parse(JSON.stringify(data)) as ClairWashData;
}

function problemMessages(data: ClairWashData): string[] {
  const result = validateDataIntegrity(data);
  if (result.ok) {
    return [];
  }
  return result.error.map((problem) => problem.message);
}

describe("data integrity validator", () => {
  it("menerima seed yang konsisten", async () => {
    expect(problemMessages(await buildSeedData(seedTime))).toEqual([]);
  });

  it("menolak foreign key yang rusak", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.orders[0].partnerId = "ptn_tidak_ada";

    expect(problemMessages(data)).toContain(
      `Pesanan ${data.orders[0].orderCode} tidak memiliki mitra.`,
    );
  });

  it("menolak riwayat status yang tidak berurutan", async () => {
    const data = clone(await buildSeedData(seedTime));
    const history = data.orderHistory
      .filter((item) => item.orderId === data.orders[0].id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    history[1].previousStatus = "completed";

    expect(problemMessages(data)).toContain(
      `Riwayat ${data.orders[0].orderCode} tidak berurutan.`,
    );
  });

  it("menolak total harga yang tidak cocok", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.orders[0].totalPrice += 1;

    expect(problemMessages(data)).toContain(
      `Perhitungan harga ${data.orders[0].orderCode} tidak cocok.`,
    );
  });

  it("menolak komisi yang salah", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.orders[0].commissionAmount += 1;

    expect(problemMessages(data)).toContain(
      `Perhitungan harga ${data.orders[0].orderCode} tidak cocok.`,
    );
  });

  it("menolak pembayaran yang tidak sesuai status pesanan", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.payments[0].status = "unpaid";

    expect(problemMessages(data)).toContain(
      `Pembayaran ${data.orders[0].orderCode} tidak cocok.`,
    );
  });
});
