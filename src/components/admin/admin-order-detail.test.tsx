// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { getAllowedActions, type CustomerOrderDetail } from "@/services/order.service";
import type { Order } from "@/types/entities";
import { AdminOrderDetailView } from "./admin-order-detail";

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

async function awaitingFixture(): Promise<CustomerOrderDetail> {
  const data = await buildSeedData(seedTime);
  const order = data.orders.find((item) => item.orderCode.endsWith("0001"));

  if (!order) {
    throw new Error("Fixture pesanan tidak ditemukan.");
  }

  const awaitingOrder: Order = {
    ...order,
    status: "awaiting_customer_approval",
    actualWeightKg: 4.5,
    weightVerifiedAt: seedTime.toISOString(),
  };
  const adjustment = {
    id: "adj_admin_detail",
    orderId: order.id,
    estimatedWeightKg: 3.4,
    actualWeightKg: 4.5,
    previousTotalPrice: 38_000,
    adjustedTotalPrice: 45_000,
    differenceAmount: 7_000,
    result: "naik" as const,
    decision: "menunggu" as const,
    requiredApproval: true,
    recordedBy: "partner_test",
    createdAt: seedTime.toISOString(),
  };

  return {
    order: awaitingOrder,
    payment: data.payments.find((item) => item.orderId === order.id) ?? null,
    payments: data.payments.filter((item) => item.orderId === order.id),
    adjustment,
    adjustments: [adjustment],
    history: data.orderHistory.filter((item) => item.orderId === order.id),
    partner: data.partners.find((item) => item.id === order.partnerId) ?? null,
  };
}

describe("detail pesanan admin", () => {
  it("menampilkan status menunggu, berat, riwayat penimbangan, dan aksi batal", async () => {
    const detail = await awaitingFixture();
    const onConfirm = vi.fn();
    const actions = getAllowedActions(detail.order, "admin");

    expect(actions.find((action) => action.type === "cancel")?.requiresNote).toBe(
      true,
    );

    render(
      <AdminOrderDetailView
        detail={detail}
        actions={actions}
        isSubmitting={false}
        onConfirm={onConfirm}
      />,
    );

    expect(
      screen.getAllByText("Menunggu Persetujuan Penyesuaian").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Berat perkiraan")).toBeDefined();
    expect(screen.getAllByText("3,4 kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("4,5 kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Rp45.000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("+Rp7.000").length).toBeGreaterThan(0);
    expect(screen.getByText("Riwayat Penimbangan")).toBeDefined();
    expect(
      screen.getAllByText("Menunggu persetujuan").length,
    ).toBeGreaterThan(0);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Batalkan Pesanan" })[0]!,
    );
    const confirmButtons = screen.getAllByRole("button", {
      name: "Batalkan Pesanan",
    });
    const confirmButton = confirmButtons[confirmButtons.length - 1]!;
    expect(confirmButton).toBeDefined();
    const noteInput = screen.getByLabelText(/Alasan pembatalan/i);
    expect(noteInput).toBeDefined();

    fireEvent.change(noteInput, {
      target: { value: "Pelanggan tidak merespons penimbangan." },
    });
    fireEvent.click(confirmButton);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0]?.[0]?.type).toBe("cancel");
    expect(onConfirm.mock.calls[0]?.[1]).toBe(
      "Pelanggan tidak merespons penimbangan.",
    );
  });

  it("tidak menampilkan aksi untuk status yang tidak mengizinkan admin", async () => {
    const detail = await awaitingFixture();
    const completed = await buildSeedData(seedTime);
    const order = completed.orders.find((item) => item.orderCode.endsWith("0001"));

    expect(order).toBeDefined();
    if (!order) {
      return;
    }

    render(
      <AdminOrderDetailView
        detail={{ ...detail, order: { ...order, status: "completed" } }}
        actions={getAllowedActions({ ...order, status: "completed" }, "admin")}
        isSubmitting={false}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.queryByText("Aksi Admin")).toBeNull();
    expect(screen.getByText("Riwayat Penimbangan")).toBeDefined();
  });
});
