import {
  canTransition,
  isTerminalStatus,
  type OrderActor,
} from "@/lib/constants/order-status";
import { createError } from "@/lib/errors";
import { nowIso } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { err, ok, type Result } from "@/lib/result";
import type { Order, OrderStatus, OrderStatusHistory } from "@/types/entities";

export interface TransitionOrderInput {
  order: Order;
  to: OrderStatus;
  actor: OrderActor;
  changedBy?: string;
  note?: string;
  now?: Date;
}

export interface TransitionOrderResult {
  order: Order;
  history: OrderStatusHistory;
}

export function applyOrderTransition(
  input: TransitionOrderInput,
): Result<TransitionOrderResult> {
  const currentStatus = input.order.status;

  if (isTerminalStatus(currentStatus)) {
    return err(
      createError(
        "INVALID_TRANSITION",
        "Pesanan sudah berada pada status akhir dan tidak dapat diubah.",
      ),
    );
  }

  const context = {
    serviceType: input.order.serviceTypeSnapshot,
    fulfillmentMethod: input.order.fulfillmentMethod,
    actor: input.actor,
  };

  if (!canTransition(currentStatus, input.to, context)) {
    return err(
      createError(
        "INVALID_TRANSITION",
        `Perubahan status ${currentStatus} menjadi ${input.to} tidak diizinkan.`,
      ),
    );
  }

  if ((input.to === "rejected" || input.to === "cancelled") && !input.note) {
    return err(
      createError("VALIDATION_FAILED", "Alasan perubahan status wajib diisi."),
    );
  }

  const timestamp = nowIso(input.now);
  const changedBy = input.changedBy ?? input.actor;

  const history: OrderStatusHistory = {
    id: createId("hst_"),
    orderId: input.order.id,
    previousStatus: currentStatus,
    newStatus: input.to,
    changedBy,
    ...(input.note ? { note: input.note } : {}),
    createdAt: timestamp,
  };

  const updatedOrder: Order = {
    ...input.order,
    status: input.to,
    updatedAt: timestamp,
    ...(input.to === "completed" ? { completedAt: timestamp } : {}),
    ...(input.to === "rejected" ? { rejectionReason: input.note } : {}),
    ...(input.to === "cancelled"
      ? { cancellationReason: input.note, cancelledBy: changedBy }
      : {}),
  };

  return ok({ order: updatedOrder, history });
}
