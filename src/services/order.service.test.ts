import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import { applyOrderTransition } from "./order.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

async function pendingOrder() {
  const data = await buildSeedData(seedTime);
  const order = data.orders.find(
    (item) => item.status === "pending_partner_confirmation",
  );

  if (!order) {
    throw new Error("Pesanan pending tidak ditemukan pada seed.");
  }

  return order;
}

describe("order service transitions", () => {
  it("mencatat riwayat saat transisi valid", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "confirmed",
      actor: "partner",
      changedBy: "partner",
      now: seedTime,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value.order.status).toBe("confirmed");
    expect(result.value.order.updatedAt).toBe(seedTime.toISOString());
    expect(result.value.history.previousStatus).toBe(
      "pending_partner_confirmation",
    );
    expect(result.value.history.newStatus).toBe("confirmed");
  });

  it("menolak transisi tidak sah dengan pesan Bahasa Indonesia", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "washing",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_TRANSITION");
      expect(result.error.message).toMatch(/tidak diizinkan/);
    }
  });

  it("membatasi aksi berdasarkan aktor", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "confirmed",
      actor: "customer",
    });

    expect(result.ok).toBe(false);
  });

  it("menolak perubahan dari status akhir", async () => {
    const data = await buildSeedData(seedTime);
    const completed = data.orders.find((item) => item.status === "completed");

    if (!completed) {
      throw new Error("Pesanan selesai tidak ditemukan pada seed.");
    }

    const result = applyOrderTransition({
      order: completed,
      to: "washing",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toContain("status akhir");
    }
  });

  it("mewajibkan alasan untuk penolakan", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "rejected",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_FAILED");
    }
  });
});
