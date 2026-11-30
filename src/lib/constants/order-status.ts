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

export type OrderActionType =
  | "cancel"
  | "reject"
  | "confirm"
  | "start_pickup"
  | "await_dropoff"
  | "mark_picked_up"
  | "mark_received"
  | "start_washing"
  | "start_ironing"
  | "start_drying"
  | "mark_ready"
  | "start_delivery"
  | "await_pickup"
  | "confirm_received"
  | "complete"
  | "record_weight"
  | "approve_adjustment_wash"
  | "approve_adjustment_iron";

export type OrderActionKind = "transition" | "service";

export interface OrderActionDefinition {
  type: OrderActionType;
  kind: OrderActionKind;
  to: OrderStatus;
  label: string;
  actors: readonly OrderActor[];
}

export const ORDER_ACTIONS: readonly OrderActionDefinition[] = [
  { type: "cancel", kind: "transition", to: "cancelled", label: "Batalkan Pesanan", actors: ["customer", "admin"] },
  { type: "confirm", kind: "transition", to: "confirmed", label: "Terima Pesanan", actors: ["partner"] },
  { type: "reject", kind: "transition", to: "rejected", label: "Tolak Pesanan", actors: ["partner"] },
  { type: "start_pickup", kind: "transition", to: "awaiting_pickup", label: "Jadwalkan Penjemputan", actors: ["partner"] },
  { type: "await_dropoff", kind: "transition", to: "awaiting_customer_dropoff", label: "Minta Penyerahan Pelanggan", actors: ["partner"] },
  { type: "mark_picked_up", kind: "transition", to: "picked_up", label: "Tandai Sudah Dijemput", actors: ["partner"] },
  { type: "mark_received", kind: "transition", to: "received_at_partner", label: "Tandai Diterima Mitra", actors: ["partner"] },
  { type: "record_weight", kind: "service", to: "awaiting_customer_approval", label: "Catat Berat Aktual", actors: ["partner"] },
  { type: "approve_adjustment_wash", kind: "service", to: "washing", label: "Setujui Penyesuaian", actors: ["customer"] },
  { type: "approve_adjustment_iron", kind: "service", to: "ironing", label: "Setujui Penyesuaian", actors: ["customer"] },
  { type: "start_washing", kind: "transition", to: "washing", label: "Mulai Pencucian", actors: ["partner"] },
  { type: "start_ironing", kind: "transition", to: "ironing", label: "Mulai Setrikaan", actors: ["partner"] },
  { type: "start_drying", kind: "transition", to: "drying", label: "Mulai Pengeringan", actors: ["partner"] },
  { type: "mark_ready", kind: "transition", to: "ready", label: "Tandai Siap", actors: ["partner"] },
  { type: "start_delivery", kind: "transition", to: "out_for_delivery", label: "Mulai Pengantaran", actors: ["partner"] },
  { type: "await_pickup", kind: "transition", to: "awaiting_customer_pickup", label: "Tunggu Pelanggan Mengambil", actors: ["partner"] },
  { type: "confirm_received", kind: "transition", to: "completed", label: "Konfirmasi Pesanan Diterima", actors: ["customer"] },
  { type: "complete", kind: "transition", to: "completed", label: "Tandai Selesai", actors: ["partner"] },
];

export function actionRequiresNote(
  action: OrderActionDefinition,
  actor: OrderActor,
): boolean {
  return action.to === "rejected" || (action.to === "cancelled" && actor === "admin");
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_partner_confirmation: "Menunggu Konfirmasi",
  confirmed: "Dikonfirmasi",
  awaiting_pickup: "Menunggu Penjemputan",
  picked_up: "Sudah Dijemput",
  awaiting_customer_dropoff: "Menunggu Penyerahan Pelanggan",
  received_at_partner: "Diterima Mitra",
  awaiting_customer_approval: "Menunggu Persetujuan Penyesuaian",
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

export const ORDER_STATUSES = Object.keys(
  STATUS_LABELS,
) as readonly OrderStatus[];

export const STATUS_TONES: Record<OrderStatus, StatusTone> = {
  pending_partner_confirmation: "waiting",
  confirmed: "confirmed",
  awaiting_pickup: "waiting",
  picked_up: "processing",
  awaiting_customer_dropoff: "waiting",
  received_at_partner: "confirmed",
  awaiting_customer_approval: "waiting",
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
  received_at_partner: ({ actor, serviceType }) => {
    if (actor !== "partner") {
      return [];
    }

    const nextProcessingStatus: OrderStatus =
      serviceType === "iron_only" ? "ironing" : "washing";

    return ["awaiting_customer_approval", nextProcessingStatus];
  },
  awaiting_customer_approval: ({ actor, serviceType }) => {
    if (actor === "customer") {
      return [
        serviceType === "iron_only" ? "ironing" : "washing",
        "cancelled",
      ];
    }
    if (actor === "admin") {
      return ["cancelled"];
    }
    return [];
  },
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
