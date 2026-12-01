// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { getAllowedActions } from "@/services/order.service";
import type { Order, OrderAdjustment } from "@/types/entities";
import { AdjustmentApprovalCard } from "./adjustment-approval-card";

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

  const awaitingOrder: Order = { ...order, status: "awaiting_customer_approval" };
  const adjustment: OrderAdjustment = {
    id: "adj_test",
    orderId: order.id,
    estimatedWeightKg: 3.4,
    actualWeightKg: 4.5,
    previousTotalPrice: 38_000,
    adjustedTotalPrice: 45_000,
    differenceAmount: 7_000,
    result: "naik",
    decision: "menunggu",
    requiredApproval: true,
    recordedBy: "partner_test",
    createdAt: seedTime.toISOString(),
  };

  return { awaitingOrder, adjustment };
}

describe("kartu persetujuan penyesuaian pelanggan", () => {
  it("menampilkan tombol dari aksi yang diizinkan dan memanggil callback", async () => {
    const { awaitingOrder, adjustment } = await fixture();
    const onApprove = vi.fn();
    const onReject = vi.fn();
    const actions = getAllowedActions(awaitingOrder, "customer");

    render(
      <AdjustmentApprovalCard
        order={awaitingOrder}
        adjustment={adjustment}
        actions={actions}
        error={null}
        isSubmitting={false}
        onApprove={onApprove}
        onReject={onReject}
      />,
    );

    expect(screen.getByText("4,5 kg")).toBeDefined();
    expect(screen.getAllByText("Rp38.000")).toBeDefined();
    expect(screen.getAllByText("Rp45.000")).toBeDefined();
    expect(screen.getByText("+Rp7.000")).toBeDefined();
    expect(screen.getByText(/Menunggu persetujuan Anda/)).toBeDefined();

    const approveButton = screen.getByRole("button", {
      name: "Setujui Penyesuaian",
    });
    const rejectButton = screen.getByRole("button", {
      name: "Tolak Penyesuaian",
    });
    expect(
      actions.some((action) => action.label === approveButton.textContent),
    ).toBe(true);

    fireEvent.click(approveButton);
    fireEvent.click(rejectButton);
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it("menampilkan kondisi ditolak tanpa tombol persetujuan", async () => {
    const { awaitingOrder, adjustment } = await fixture();
    const onApprove = vi.fn();
    const onReject = vi.fn();

    render(
      <AdjustmentApprovalCard
        order={awaitingOrder}
        adjustment={{
          ...adjustment,
          decision: "ditolak",
          decidedBy: "customer_test",
          decidedAt: seedTime.toISOString(),
        }}
        actions={getAllowedActions(awaitingOrder, "customer")}
        error={null}
        isSubmitting={false}
        onApprove={onApprove}
        onReject={onReject}
      />,
    );

    expect(screen.getByText(/Penyesuaian ditolak. Pesanan dibatalkan./)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Setujui Penyesuaian" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Tolak Penyesuaian" })).toBeNull();
    expect(onApprove).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });
});
