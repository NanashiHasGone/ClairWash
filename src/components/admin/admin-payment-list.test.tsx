// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { AdminPaymentListView } from "./admin-payment-list";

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

describe("daftar transaksi admin", () => {
  it("menandai pembayaran unpaid setelah konfirmasi", async () => {
    const data = await buildSeedData(seedTime);
    const rows = data.payments.map((payment) => {
      const order = data.orders.find((item) => item.id === payment.orderId);

      return {
        payment,
        orderCode: order?.orderCode ?? "-",
        customerName: order?.customerNameSnapshot ?? "-",
        partnerName: order?.partnerNameSnapshot ?? "-",
      };
    });
    const unpaid = rows.find(
      (row) => row.payment.status === "unpaid" && row.payment.kind === "initial",
    );

    expect(unpaid).toBeDefined();
    if (!unpaid) {
      return;
    }

    const onMarkPaid = vi.fn();
    render(
      <AdminPaymentListView
        overview={{
          rows,
          paidCount: 2,
          unpaidCount: 2,
          refundedCount: 1,
          failedCount: 0,
          commissionTotal: 2_800,
        }}
        isSubmitting={false}
        onMarkPaid={onMarkPaid}
      />,
    );

    expect(screen.getAllByText("Belum Dibayar").length).toBeGreaterThan(0);
    const markButtons = screen.getAllByRole("button", { name: "Tandai Lunas" });
    fireEvent.click(markButtons[0]!);

    const confirmButtons = screen.getAllByRole("button", {
      name: "Tandai Lunas",
    });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);

    expect(onMarkPaid).toHaveBeenCalledWith(unpaid.payment.id);
  });
});
