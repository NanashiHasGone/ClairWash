// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import type { Payment } from "@/types/entities";
import { AdjustmentPaymentCard } from "./adjustment-payment-card";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

beforeAll(() => {
  if (!globalThis.TextEncoder) {
    vi.stubGlobal("TextEncoder", TextEncoder);
  }
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
});

async function fixture() {
  const data = await buildSeedData(seedTime);
  const order = data.orders.find((item) => item.orderCode.endsWith("0001"));

  if (!order) {
    throw new Error("Fixture pesanan tidak ditemukan.");
  }

  const payment: Payment = {
    id: "pay_topup",
    orderId: order.id,
    kind: "top_up",
    method: "digital_simulated",
    amount: 7_000,
    status: "unpaid",
    createdAt: seedTime.toISOString(),
  };
  const refund: Payment = {
    ...payment,
    id: "pay_refund",
    kind: "partial_refund",
    amount: 7_000,
    status: "refunded",
  };

  return { order, payment, refund };
}

describe("kartu pembayaran penyesuaian", () => {
  it("menampilkan tombol bayar kekurangan untuk pelanggan", async () => {
    const { order, payment } = await fixture();
    const onPay = vi.fn();

    render(
      <AdjustmentPaymentCard
        order={order}
        topUp={payment}
        partialRefund={null}
        canPay
        error={null}
        isSubmitting={false}
        onPay={onPay}
      />,
    );

    expect(screen.getByText("Kekurangan Rp7.000")).toBeDefined();
    const button = screen.getByRole("button", { name: "Bayar Kekurangan" });
    fireEvent.click(button);
    expect(onPay).toHaveBeenCalledTimes(1);
  });

  it("menampilkan catatan pengembalian sebagian tanpa tombol untuk mitra", async () => {
    const { order, refund } = await fixture();

    render(
      <AdjustmentPaymentCard
        order={order}
        topUp={null}
        partialRefund={refund}
        canPay={false}
        error={null}
        isSubmitting={false}
      />,
    );

    expect(screen.getByText("Pengembalian sebagian Rp7.000")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
