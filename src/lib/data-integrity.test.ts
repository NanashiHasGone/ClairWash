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

  it("menerima penyesuaian berat yang konsisten", async () => {
    const data = clone(await buildSeedData(seedTime));
    const order = data.orders.find((item) => item.status === "completed");
    const user = data.users[0];

    if (!order || !user) {
      throw new Error("Pesanan selesai atau pengguna tidak ditemukan.");
    }

    order.actualWeightKg = 3.9;
    order.weightVerifiedAt = "2026-11-29T01:00:00.000Z";
    data.orderAdjustments.push({
      id: "adj_valid",
      orderId: order.id,
      estimatedWeightKg: 3.4,
      actualWeightKg: 3.9,
      previousTotalPrice: 38_000,
      adjustedTotalPrice: 38_000,
      differenceAmount: 0,
      result: "naik",
      decision: "diterapkan_otomatis",
      requiredApproval: false,
      recordedBy: user.id,
      decidedBy: user.id,
      createdAt: "2026-11-29T01:00:00.000Z",
      decidedAt: "2026-11-29T01:00:00.000Z",
    });

    expect(problemMessages(data)).toEqual([]);
  });

  it("menolak penyesuaian dengan selisih harga yang tidak cocok", async () => {
    const data = clone(await buildSeedData(seedTime));
    const order = data.orders.find((item) => item.status === "completed");
    const user = data.users[0];

    if (!order || !user) {
      throw new Error("Pesanan selesai atau pengguna tidak ditemukan.");
    }

    order.actualWeightKg = 3.9;
    order.weightVerifiedAt = "2026-11-29T01:00:00.000Z";
    data.orderAdjustments.push({
      id: "adj_invalid",
      orderId: order.id,
      estimatedWeightKg: 3.4,
      actualWeightKg: 3.9,
      previousTotalPrice: 38_000,
      adjustedTotalPrice: 45_000,
      differenceAmount: 6_000,
      result: "naik",
      decision: "diterapkan_otomatis",
      requiredApproval: false,
      recordedBy: user.id,
      decidedBy: user.id,
      createdAt: "2026-11-29T01:00:00.000Z",
      decidedAt: "2026-11-29T01:00:00.000Z",
    });

    expect(problemMessages(data)).toContain(
      "Penyesuaian adj_invalid memiliki harga tidak cocok.",
    );
  });

  it("menolak penyesuaian menunggu pada status pesanan lain", async () => {
    const data = clone(await buildSeedData(seedTime));
    const order = data.orders.find((item) => item.status === "completed");
    const user = data.users[0];

    if (!order || !user) {
      throw new Error("Pesanan selesai atau pengguna tidak ditemukan.");
    }

    data.orderAdjustments.push({
      id: "adj_pending",
      orderId: order.id,
      estimatedWeightKg: 3.4,
      actualWeightKg: 4.5,
      previousTotalPrice: 38_000,
      adjustedTotalPrice: 45_000,
      differenceAmount: 7_000,
      result: "naik",
      decision: "menunggu",
      requiredApproval: true,
      recordedBy: user.id,
      createdAt: "2026-11-29T01:00:00.000Z",
    });

    expect(problemMessages(data)).toContain(
      `Pesanan ${order.orderCode} memiliki penyesuaian menunggu di status lain.`,
    );
  });

  it("menolak pembayaran awal yang hilang", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.payments[0].kind = "top_up";

    expect(problemMessages(data)).toContain(
      `Pesanan ${data.orders[0].orderCode} wajib memiliki satu pembayaran awal.`,
    );
  });

  it("menerima pesanan lama walau harga layanan, komisi, dan profil mitra diubah", async () => {
    const data = clone(await buildSeedData(seedTime));
    const order = data.orders[0];
    const service = data.services.find((item) => item.id === order.serviceId);
    const partner = data.partners.find((item) => item.id === order.partnerId);

    expect(service).toBeDefined();
    expect(partner).toBeDefined();
    if (service) {
      service.pricePerKg = 9_999;
      service.minimumChargeKg = 10;
      service.name = "Layanan Baru";
      service.type = "iron_only";
    }
    if (partner) {
      partner.businessName = "Nama Usaha Baru";
      partner.deliveryFee = 99_000;
    }
    data.settings.commissionRate = 50;

    expect(problemMessages(data)).toEqual([]);
    expect(order.totalPrice).toBe(38_000);
  });

  it("tetap menolak snapshot harga yang dirusak", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.orders[0].pricePerKgSnapshot = 9_999;

    expect(problemMessages(data)).toContain(
      `Perhitungan harga ${data.orders[0].orderCode} tidak cocok.`,
    );
  });

  it("tetap menolak snapshot identitas pelanggan yang tidak disinkronkan", async () => {
    const data = clone(await buildSeedData(seedTime));
    data.orders[0].customerPhoneSnapshot = "0812-9999-9999";

    expect(problemMessages(data)).toContain(
      `Snapshot pelanggan ${data.orders[0].orderCode} tidak cocok.`,
    );
  });
});
