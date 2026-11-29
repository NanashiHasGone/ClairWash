import type {
  FulfillmentMethod,
  OrderStatus,
  Role,
  ServiceType,
} from "@/types/entities";

export const TERMINAL_STATUSES = [
  "completed",
  "rejected",
  "cancelled",
] as const satisfies readonly OrderStatus[];

export type StatusTone =
  | "waiting"
  | "confirmed"
  | "processing"
  | "ready"
  | "completed"
  | "rejected"
  | "refunded";

export type OrderActor = Role | "system";

export interface TransitionContext {
  serviceType: ServiceType;
  fulfillmentMethod: FulfillmentMethod;
  actor: OrderActor;
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_partner_confirmation: "Menunggu Konfirmasi",
  confirmed: "Dikonfirmasi",
  awaiting_pickup: "Menunggu Penjemputan",
  picked_up: "Sudah Dijemput",
  awaiting_customer_dropoff: "Menunggu Penyerahan Pelanggan",
  received_at_partner: "Diterima Mitra",
  washing: "Dalam Pencucian",
  drying: "Dalam Pengeringan",
  ironing: "Dalam Setrikaan",
  ready: "Siap Diambil",
  out_for_delivery: "Dalam Pengantaran",
  awaiting_customer_pickup: "Menunggu Diambil Pelanggan",
  completed: "Selesai",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

export const STATUS_TONES: Record<OrderStatus, StatusTone> = {
  pending_partner_confirmation: "waiting",
  confirmed: "confirmed",
  awaiting_pickup: "waiting",
  picked_up: "processing",
  awaiting_customer_dropoff: "waiting",
  received_at_partner: "confirmed",
  washing: "processing",
  drying: "processing",
  ironing: "processing",
  ready: "ready",
  out_for_delivery: "processing",
  awaiting_customer_pickup: "ready",
  completed: "completed",
  rejected: "rejected",
  cancelled: "rejected",
};

const transitionTable: Record<
  OrderStatus,
  (context: TransitionContext) => OrderStatus[]
> = {
  pending_partner_confirmation: ({ actor }) => {
    if (actor === "partner") {
      return ["confirmed", "rejected"];
    }
    if (actor === "customer" || actor === "admin") {
      return ["cancelled"];
    }
    return [];
  },
  confirmed: ({ actor, fulfillmentMethod }) => {
    if (actor === "partner") {
      return [
        fulfillmentMethod === "pickup_delivery"
          ? "awaiting_pickup"
          : "awaiting_customer_dropoff",
      ];
    }
    if (actor === "customer" || actor === "admin") {
      return ["cancelled"];
    }
    return [];
  },
  awaiting_pickup: ({ actor }) => {
    if (actor === "partner") {
      return ["picked_up"];
    }
    if (actor === "customer" || actor === "admin") {
      return ["cancelled"];
    }
    return [];
  },
  picked_up: ({ actor }) =>
    actor === "partner" ? ["received_at_partner"] : [],
  awaiting_customer_dropoff: ({ actor }) => {
    if (actor === "partner") {
      return ["received_at_partner"];
    }
    if (actor === "customer" || actor === "admin") {
      return ["cancelled"];
    }
    return [];
  },
  received_at_partner: ({ actor, serviceType }) =>
    actor === "partner"
      ? [serviceType === "iron_only" ? "ironing" : "washing"]
      : [],
  washing: ({ actor, serviceType }) =>
    actor === "partner"
      ? [serviceType === "wash_and_iron" ? "drying" : "ready"]
      : [],
  drying: ({ actor, serviceType }) =>
    actor === "partner"
      ? [serviceType === "wash_and_iron" ? "ironing" : "ready"]
      : [],
  ironing: ({ actor }) => (actor === "partner" ? ["ready"] : []),
  ready: ({ actor, fulfillmentMethod }) =>
    actor === "partner"
      ? [
          fulfillmentMethod === "pickup_delivery"
            ? "out_for_delivery"
            : "awaiting_customer_pickup",
        ]
      : [],
  out_for_delivery: ({ actor }) =>
    actor === "customer" || actor === "partner" ? ["completed"] : [],
  awaiting_customer_pickup: ({ actor }) =>
    actor === "partner" ? ["completed"] : [],
  completed: () => [],
  rejected: () => [],
  cancelled: () => [],
};

export function getAllowedTransitions(
  from: OrderStatus,
  context: TransitionContext,
): OrderStatus[] {
  return transitionTable[from](context);
}

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  context: TransitionContext,
): boolean {
  return getAllowedTransitions(from, context).includes(to);
}

export function isTerminalStatus(status: OrderStatus): boolean {
  return (TERMINAL_STATUSES as readonly OrderStatus[]).includes(status);
}
