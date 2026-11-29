import { describe, expect, it } from "vitest";
import type { Order, OrderStatus } from "@/types/entities";
import { countOrdersByTab, filterOrders } from "./order-list";

function fakeOrder(suffix: string, status: OrderStatus): Order {
  return {
    id: `ord_${suffix}`,
    orderCode: `CW-20261129-${suffix}`,
    status,
    createdAt: `2026-11-${suffix.slice(-2)}T00:00:00.000Z`,
  } as Order;
}

const orders = [
  fakeOrder("0001", "completed"),
  fakeOrder("0002", "washing"),
  fakeOrder("0003", "awaiting_customer_pickup"),
  fakeOrder("0004", "pending_partner_confirmation"),
  fakeOrder("0005", "rejected"),
  fakeOrder("0006", "cancelled"),
];

describe("customer order list helpers", () => {
  it("menghitung jumlah pada tiap tab", () => {
    expect(countOrdersByTab(orders)).toEqual({
      active: 3,
      completed: 1,
      closed: 2,
    });
  });

  it("memisahkan pesanan aktif, selesai, dan ditutup", () => {
    expect(filterOrders(orders, { tab: "active" }).map((item) => item.id)).toEqual([
      "ord_0004",
      "ord_0003",
      "ord_0002",
    ]);
    expect(filterOrders(orders, { tab: "completed" }).map((item) => item.id)).toEqual([
      "ord_0001",
    ]);
    expect(filterOrders(orders, { tab: "closed" }).map((item) => item.id)).toEqual([
      "ord_0006",
      "ord_0005",
    ]);
  });

  it("menggabungkan filter status dengan tab", () => {
    const result = filterOrders(orders, {
      tab: "active",
      status: "washing",
    });
    expect(result.map((item) => item.id)).toEqual(["ord_0002"]);
  });

  it("mencari kode pesanan tanpa memperhatikan huruf besar", () => {
    const result = filterOrders(orders, {
      tab: "all",
      query: "cw-20261129-0004",
    });
    expect(result.map((item) => item.id)).toEqual(["ord_0004"]);
    expect(
      filterOrders(orders, { tab: "all", query: "tidak ada" }),
    ).toEqual([]);
  });
});
