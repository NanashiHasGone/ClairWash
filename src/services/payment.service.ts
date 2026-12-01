import { z } from "zod";
import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { nowIso } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import type {
  Order,
  Payment,
  PaymentKind,
  PaymentStatus,
} from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

const orderIdSchema = z.string().trim().min(1);

export interface SimulatePaymentOptions {
  now?: Date;
  recordedBy?: string;
}

export interface AdjustmentPaymentInput {
  kind: Extract<PaymentKind, "top_up" | "partial_refund">;
  order: Pick<Order, "id" | "orderCode" | "paymentMethod">;
  amount: number;
  now: Date;
  recordedBy?: string;
}

export interface SimulatePaymentResult {
  order: Order;
  payment: Payment;
}

export interface PaymentService {
  getForOrder(orderId: string): Result<Payment | null>;
  getPendingTopUpForOrder(orderId: string): Result<Payment | null>;
  simulateDigitalPayment(
    orderId: string,
    options?: SimulatePaymentOptions,
  ): Result<SimulatePaymentResult>;
  simulateTopUpPayment(
    orderId: string,
    options?: SimulatePaymentOptions,
  ): Result<SimulatePaymentResult>;
}

export function createInitialPayment(
  order: Pick<Order, "id" | "orderCode" | "totalPrice" | "paymentMethod">,
  now: Date = new Date(),
): Payment {
  return {
    id: createId("pay_"),
    orderId: order.id,
    kind: "initial",
    method: order.paymentMethod,
    amount: order.totalPrice,
    status: "unpaid",
    createdAt: nowIso(now),
  };
}

export function deriveOrderPaymentStatus(
  payments: readonly Payment[],
): PaymentStatus {
  const payablePayments = payments.filter(
    (payment) => payment.kind !== "partial_refund",
  );

  if (payablePayments.some((payment) => payment.status === "refunded")) {
    return "refunded";
  }

  if (payablePayments.some((payment) => payment.status === "failed")) {
    return "failed";
  }

  if (payablePayments.length === 0) {
    return "unpaid";
  }

  if (payablePayments.every((payment) => payment.status === "paid")) {
    return "paid";
  }

  return "unpaid";
}

export interface AdjustmentPayments {
  topUp: Payment | null;
  partialRefund: Payment | null;
}

export function selectAdjustmentPayments(
  payments: readonly Payment[],
): AdjustmentPayments {
  return {
    topUp:
      payments.find(
        (payment) => payment.kind === "top_up" && payment.status === "unpaid",
      ) ?? null,
    partialRefund:
      payments.find((payment) => payment.kind === "partial_refund") ?? null,
  };
}

export function createAdjustmentPayment(input: AdjustmentPaymentInput): Payment {
  const timestamp = nowIso(input.now);
  const isTopUp = input.kind === "top_up";

  return {
    id: createId("pay_"),
    orderId: input.order.id,
    kind: input.kind,
    method: input.order.paymentMethod,
    amount: input.amount,
    status: isTopUp ? "unpaid" : "refunded",
    ...(input.order.paymentMethod === "digital_simulated"
      ? { reference: `${isTopUp ? "TOP" : "REF"}-${input.order.orderCode.slice(-4)}` }
      : {}),
    ...(isTopUp ? {} : { refundedAt: timestamp }),
    ...(input.recordedBy ? { recordedBy: input.recordedBy } : {}),
    createdAt: timestamp,
  };
}

export function buildRefundedPayment(
  payment: Payment,
  timestamp: string,
  recordedBy?: string,
): Payment {
  return {
    ...payment,
    status: "refunded",
    refundedAt: timestamp,
    ...(recordedBy ? { recordedBy } : {}),
  };
}

export function buildCashPayment(
  payment: Payment,
  timestamp: string,
  recordedBy?: string,
): Payment {
  return {
    ...payment,
    status: "paid",
    paidAt: timestamp,
    ...(recordedBy ? { recordedBy } : {}),
  };
}

export function buildMarkedPaidPayment(
  payment: Payment,
  timestamp: string,
  recordedBy?: string,
  fallbackReference?: string,
): Payment {
  return {
    ...payment,
    status: "paid",
    reference:
      payment.reference ??
      (payment.method === "digital_simulated"
        ? fallbackReference ?? `SIM-${payment.id.slice(-4)}`
        : undefined),
    paidAt: timestamp,
    ...(recordedBy ? { recordedBy } : {}),
  };
}

function simulateSelectedPayment(
  container: ServiceContainer,
  payment: Payment,
  order: Order,
  options: SimulatePaymentOptions,
): Result<SimulatePaymentResult> {
  if (payment.method !== "digital_simulated") {
    return err(
      createError(
        "VALIDATION_FAILED",
        "Simulasi hanya tersedia untuk pembayaran digital.",
      ),
    );
  }

  if (payment.status === "paid") {
    return err(createError("CONFLICT", "Pembayaran ini sudah berhasil."));
  }

  if (payment.status !== "unpaid") {
    return err(
      createError("CONFLICT", "Pembayaran ini tidak dapat disimulasikan."),
    );
  }

  const timestamp = nowIso(options.now);
  const updatedPayment = buildMarkedPaidPayment(
    payment,
    timestamp,
    options.recordedBy,
    `SIM-${order.orderCode.slice(-4)}`,
  );
  const paymentsResult = container.repositories.payments.getAll();

  if (!paymentsResult.ok) {
    return err(paymentsResult.error);
  }

  const updatedPayments = paymentsResult.value.map((item) =>
    item.orderId === order.id && item.id === payment.id ? updatedPayment : item,
  );
  const updatedOrder: Order = {
    ...order,
    paymentStatus: deriveOrderPaymentStatus(
      updatedPayments.filter((item) => item.orderId === order.id),
    ),
    updatedAt: timestamp,
  };

  const savedOrder = container.repositories.orders.update(updatedOrder);

  if (!savedOrder.ok) {
    return err(savedOrder.error);
  }

  const savedPayment = container.repositories.payments.update(updatedPayment);

  if (!savedPayment.ok) {
    return err(savedPayment.error);
  }

  return ok({ order: updatedOrder, payment: updatedPayment });
}

function findPendingTopUp(
  container: ServiceContainer,
  orderId: string,
): Result<Payment | null> {
  const result = container.repositories.payments.getAll();

  if (!result.ok) {
    return err(result.error);
  }

  return ok(
    selectAdjustmentPayments(
      result.value.filter((payment) => payment.orderId === orderId),
    ).topUp,
  );
}

export function createPaymentService(
  container: ServiceContainer = createDefaultContainer(),
): PaymentService {
  return {
    getForOrder(orderId: string): Result<Payment | null> {
      const parsedId = orderIdSchema.safeParse(orderId);

      if (!parsedId.success) {
        return err(createError("VALIDATION_FAILED", "Id pesanan tidak valid."));
      }

      const result = container.repositories.payments.getAll();

      if (!result.ok) {
        return err(result.error);
      }

      return ok(
        result.value.find((payment) => payment.orderId === parsedId.data) ?? null,
      );
    },

    getPendingTopUpForOrder(orderId: string): Result<Payment | null> {
      const parsedId = orderIdSchema.safeParse(orderId);

      if (!parsedId.success) {
        return err(createError("VALIDATION_FAILED", "Id pesanan tidak valid."));
      }

      return findPendingTopUp(container, parsedId.data);
    },

    simulateDigitalPayment(
      orderId: string,
      options: SimulatePaymentOptions = {},
    ): Result<SimulatePaymentResult> {
      const parsedId = orderIdSchema.safeParse(orderId);

      if (!parsedId.success) {
        return err(createError("VALIDATION_FAILED", "Id pesanan tidak valid."));
      }

      const paymentsResult = container.repositories.payments.getAll();

      if (!paymentsResult.ok) {
        return err(paymentsResult.error);
      }

      const orderPayments = paymentsResult.value.filter(
        (item) => item.orderId === parsedId.data,
      );
      const payment =
        orderPayments.find(
          (item) => item.kind === "top_up" && item.status === "unpaid",
        ) ??
        orderPayments.find((item) => item.status === "unpaid") ??
        orderPayments[0];

      if (!payment) {
        return err(createError("NOT_FOUND", "Pembayaran tidak ditemukan."));
      }

      const orderResult = container.repositories.orders.getById(parsedId.data);

      if (!orderResult.ok) {
        return err(orderResult.error);
      }

      const order = orderResult.value;

      if (!order) {
        return err(createError("NOT_FOUND", "Pesanan tidak ditemukan."));
      }

      return simulateSelectedPayment(container, payment, order, options);
    },

    simulateTopUpPayment(
      orderId: string,
      options: SimulatePaymentOptions = {},
    ): Result<SimulatePaymentResult> {
      const parsedId = orderIdSchema.safeParse(orderId);

      if (!parsedId.success) {
        return err(createError("VALIDATION_FAILED", "Id pesanan tidak valid."));
      }

      const pending = findPendingTopUp(container, parsedId.data);

      if (!pending.ok) {
        return err(pending.error);
      }

      if (!pending.value) {
        return err(
          createError("NOT_FOUND", "Kekurangan pembayaran tidak ditemukan."),
        );
      }

      const orderResult = container.repositories.orders.getById(parsedId.data);

      if (!orderResult.ok) {
        return err(orderResult.error);
      }

      const order = orderResult.value;

      if (!order) {
        return err(createError("NOT_FOUND", "Pesanan tidak ditemukan."));
      }

      return simulateSelectedPayment(container, pending.value, order, options);
    },
  };
}
