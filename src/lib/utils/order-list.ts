import { isTerminalStatus } from "@/lib/constants/order-status";
import type { Order, OrderStatus } from "@/types/entities";

export const ORDER_TABS = ["active", "completed", "closed"] as const;
export type OrderTab = (typeof ORDER_TABS)[number] | "all";

export const ORDER_TAB_LABELS: Record<(typeof ORDER_TABS)[number], string> = {
  active: "Aktif",
  completed: "Selesai",
  closed: "Dibatalkan atau Ditolak",
};

export interface OrderFilter {
  tab: OrderTab;
  status?: OrderStatus | "all";
  query?: string;
}

export type OrderTabCounts = Record<(typeof ORDER_TABS)[number], number>;

function isInTab(order: Order, tab: OrderTab): boolean {
  if (tab === "all") {
    return true;
  }
  if (tab === "active") {
    return !isTerminalStatus(order.status);
  }
  if (tab === "completed") {
    return order.status === "completed";
  }
  return order.status === "rejected" || order.status === "cancelled";
}

export function countOrdersByTab(orders: readonly Order[]): OrderTabCounts {
  return {
    active: orders.filter((order) => isInTab(order, "active")).length,
    completed: orders.filter((order) => isInTab(order, "completed")).length,
    closed: orders.filter((order) => isInTab(order, "closed")).length,
  };
}

export function filterOrders(
  orders: readonly Order[],
  filter: OrderFilter,
): Order[] {
  const needle = filter.query?.trim().toLowerCase() ?? "";
  const status = filter.status ?? "all";

  return orders
    .filter((order) => isInTab(order, filter.tab))
    .filter((order) => status === "all" || order.status === status)
    .filter((order) => !needle || order.orderCode.toLowerCase().includes(needle))
    .sort((a, b) => {
      const byTime = b.createdAt.localeCompare(a.createdAt);
      return byTime === 0 ? b.orderCode.localeCompare(a.orderCode) : byTime;
    });
}
