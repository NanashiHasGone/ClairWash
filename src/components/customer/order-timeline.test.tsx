// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildOrderTimelineEvents } from "@/lib/utils/order-timeline";
import type { OrderAdjustment, OrderStatusHistory } from "@/types/entities";
import { OrderTimeline } from "./order-timeline";

const recordedAt = "2026-11-29T09:00:00.000Z";
const decidedAt = "2026-11-29T09:05:00.000Z";

const history: OrderStatusHistory[] = [
  {
    id: "hist_1",
    orderId: "ord_1",
    previousStatus: null,
    newStatus: "received_at_partner",
    changedBy: "partner_1",
    createdAt: "2026-11-29T08:55:00.000Z",
  },
  {
    id: "hist_2",
    orderId: "ord_1",
    previousStatus: "received_at_partner",
    newStatus: "awaiting_customer_approval",
    changedBy: "partner_1",
    createdAt: recordedAt,
  },
  {
    id: "hist_3",
    orderId: "ord_1",
    previousStatus: "awaiting_customer_approval",
    newStatus: "washing",
    changedBy: "customer_1",
    createdAt: decidedAt,
  },
];

const adjustment: OrderAdjustment = {
  id: "adj_1",
  orderId: "ord_1",
  estimatedWeightKg: 3.4,
  actualWeightKg: 4.5,
  previousTotalPrice: 38_000,
  adjustedTotalPrice: 45_000,
  differenceAmount: 7_000,
  result: "naik",
  decision: "disetujui",
  requiredApproval: true,
  recordedBy: "partner_1",
  decidedBy: "customer_1",
  createdAt: recordedAt,
  decidedAt,
};

beforeAll(() => {
  if (!globalThis.TextEncoder) {
    vi.stubGlobal("TextEncoder", TextEncoder);
  }
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
});

describe("linimasa pesanan dengan penimbangan", () => {
  it("menggabungkan riwayat status dan peristiwa penimbangan sesuai waktu", () => {
    const events = buildOrderTimelineEvents(history, adjustment);

    expect(events).toHaveLength(5);
    expect(events.map((event) => event.id)).toEqual([
      "hist_1",
      "hist_2",
      "adj_1-recorded",
      "hist_3",
      "adj_1-decided",
    ]);
  });

  it("hanya membuat satu peristiwa untuk penyesuaian otomatis", () => {
    const events = buildOrderTimelineEvents(history, {
      ...adjustment,
      decision: "diterapkan_otomatis",
      decidedAt: undefined,
      requiredApproval: false,
    });

    expect(events.filter((event) => event.kind === "adjustment")).toHaveLength(1);
    expect(events.find((event) => event.id === "adj_1-recorded")).toMatchObject({
      kind: "adjustment",
    });
  });

  it("menampilkan penimbangan dan keputusan pada tampilan linimasa", () => {
    render(
      <OrderTimeline
        history={history}
        currentStatus="washing"
        adjustment={adjustment}
      />,
    );

    expect(screen.getByText("Berat timbangan dicatat")).toBeDefined();
    expect(screen.getByText("Penyesuaian disetujui pelanggan")).toBeDefined();
    expect(screen.getByText(/Berat aktual 4,5 kg/)).toBeDefined();
    expect(screen.getByText(/Disetujui dengan berat 4,5 kg/)).toBeDefined();
    expect(screen.getByText("Menunggu Persetujuan Penyesuaian")).toBeDefined();
  });
});
