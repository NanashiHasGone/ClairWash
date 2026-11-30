import type { Order, OrderStatus } from "@/types/entities";

export const PARTNER_ORDER_GROUPS = [
  {
    id: "new",
    label: "Baru",
    statuses: ["pending_partner_confirmation", "confirmed"],
  },
  {
    id: "pickup",
    label: "Menunggu Penjemputan",
    statuses: ["awaiting_pickup", "picked_up", "awaiting_customer_dropoff"],
  },
  {
    id: "processing",
    label: "Sedang Dikerjakan",
    statuses: [
      "received_at_partner",
      "awaiting_customer_approval",
      "washing",
      "drying",
      "ironing",
    ],
  },
  {
    id: "ready",
    label: "Siap Diserahkan",
    statuses: ["ready", "out_for_delivery", "awaiting_customer_pickup"],
  },
  {
    id: "completed",
    label: "Selesai",
    statuses: ["completed"],
  },
  {
    id: "closed",
    label: "Ditolak atau Dibatalkan",
    statuses: ["rejected", "cancelled"],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  statuses: readonly OrderStatus[];
}[];

export type PartnerOrderGroupId = (typeof PARTNER_ORDER_GROUPS)[number]["id"];

export type PartnerOrderGroups = Record<PartnerOrderGroupId, Order[]>;

export function groupPartnerOrders(orders: readonly Order[]): PartnerOrderGroups {
  const groups = {} as PartnerOrderGroups;

  for (const group of PARTNER_ORDER_GROUPS) {
    groups[group.id] = [];
  }

  for (const order of orders) {
    const group = PARTNER_ORDER_GROUPS.find((item) =>
      (item.statuses as readonly OrderStatus[]).includes(order.status),
    );

    if (group) {
      groups[group.id].push(order);
    }
  }

  return groups;
}

export function countPartnerOrdersByGroup(
  orders: readonly Order[],
): Record<PartnerOrderGroupId, number> {
  const grouped = groupPartnerOrders(orders);

  return {
    new: grouped.new.length,
    pickup: grouped.pickup.length,
    processing: grouped.processing.length,
    ready: grouped.ready.length,
    completed: grouped.completed.length,
    closed: grouped.closed.length,
  };
}
