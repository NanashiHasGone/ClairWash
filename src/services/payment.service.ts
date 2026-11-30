import { z } from "zod";
import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { nowIso } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import type { Order, Payment } from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

const orderIdSchema = z.string().trim().min(1);

export interface SimulatePaymentOptions {
  now?: Date;
  recordedBy?: string;
}

export interface SimulatePaymentResult {
  order: Order;
  payment: Payment;
}

export interface PaymentService {
  getForOrder(orderId: string): Result<Payment | null>;
  simulateDigitalPayment(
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

      const payment = paymentsResult.value.find(
        (item) => item.orderId === parsedId.data,
      );

      if (!payment) {
        return err(createError("NOT_FOUND", "Pembayaran tidak ditemukan."));
      }

      if (payment.method !== "digital_simulated") {
        return err(
          createError(
            "VALIDATION_FAILED",
            "Simulasi hanya tersedia untuk pembayaran digital.",
          ),
        );
      }

      if (payment.status === "paid") {
        return err(
          createError("CONFLICT", "Pembayaran ini sudah berhasil."),
        );
      }

      if (payment.status !== "unpaid") {
        return err(
          createError("CONFLICT", "Pembayaran ini tidak dapat disimulasikan."),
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

      const timestamp = nowIso(options.now);
      const updatedPayment: Payment = {
        ...payment,
        status: "paid",
        reference: `SIM-${order.orderCode.slice(-4)}`,
        paidAt: timestamp,
        ...(options.recordedBy ? { recordedBy: options.recordedBy } : {}),
      };
      const updatedOrder: Order = {
        ...order,
        paymentStatus: "paid",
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
    },
  };
}
