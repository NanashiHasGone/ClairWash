import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { jakartaIso, jakartaParts } from "@/lib/utils/date";
import type { Order, Payment } from "@/types/entities";
import { createContainer } from "./container";
import { createOrder } from "./order.service";
import {
  buildCashPayment,
  buildRefundedPayment,
  createInitialPayment,
  createPaymentService,
} from "./payment.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup() {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return container;
}

function findOrder(
  container: ReturnType<typeof createContainer>,
  predicate: (order: Order) => boolean,
): Order {
  const order = unwrap(container.repositories.orders.getAll()).find(predicate);
  if (!order) {
    throw new Error("Pesanan tidak ditemukan.");
  }
  return order;
}

describe("payment service", () => {
  it("membuat payment awal unpaid untuk tunai dan digital", () => {
    const digital = createInitialPayment(
      {
        id: "ord_1",
        orderCode: "CW-20261129-0006",
        totalPrice: 38_000,
        paymentMethod: "digital_simulated",
      } as Order,
      seedTime,
    );
    const cash = createInitialPayment(
      {
        id: "ord_2",
        orderCode: "CW-20261129-0007",
        totalPrice: 18_000,
        paymentMethod: "cash",
      } as Order,
      seedTime,
    );

    expect(digital.status).toBe("unpaid");
    expect(digital.amount).toBe(38_000);
    expect(digital.reference).toBeUndefined();
    expect(cash.status).toBe("unpaid");
    expect(cash.amount).toBe(18_000);
    expect(cash.createdAt).toBe(seedTime.toISOString());
  });

  it("mensimulasikan pembayaran digital dan memperbarui pesanan", async () => {
    const container = await setup();
    const customer = unwrap(container.repositories.users.getAll()).find(
      (item) => item.email === "customer@clairwash.demo",
    );
    const partner = unwrap(container.repositories.partners.getAll()).find(
      (item) => item.businessName === "Segar Laundry Kampus",
    );
    const service = unwrap(container.repositories.services.getAll()).find(
      (item) => item.partnerId === partner?.id && item.name === "Wash Only",
    );
    const address = unwrap(container.repositories.addresses.getAll()).find(
      (item) => item.customerId === customer?.id,
    );

    if (!customer || !partner || !service || !address) {
      throw new Error("Data checkout tidak lengkap.");
    }

    const created = createOrder(
      {
        customerId: customer.id,
        partnerId: partner.id,
        serviceId: service.id,
        estimatedWeightKg: 3,
        fulfillmentMethod: "pickup_delivery",
        addressId: address.id,
        scheduledAt: jakartaIso(jakartaParts(seedTime), 1, 10),
        paymentMethod: "digital_simulated",
        now: seedTime,
      },
      container,
    );

    if (!created.ok) {
      throw new Error(created.error.message);
    }

    const order = created.value.order;
    const paidAt = new Date("2026-11-29T10:00:00.000Z");
    const result = createPaymentService(container).simulateDigitalPayment(
      order.id,
      { now: paidAt, recordedBy: "customer" },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.payment.status).toBe("paid");
      expect(result.value.payment.reference).toMatch(/^SIM-\d{4}$/);
      expect(result.value.payment.paidAt).toBe(paidAt.toISOString());
      expect(result.value.payment.recordedBy).toBe("customer");
      expect(result.value.order.paymentStatus).toBe("paid");
    }

    const savedPayment = unwrap(
      container.repositories.payments.getAll(),
    ).find((item) => item.orderId === order.id);
    expect(savedPayment?.status).toBe("paid");
  });

  it("menolak simulasi ulang dan pembayaran tunai", async () => {
    const container = await setup();
    const service = createPaymentService(container);
    const paid = findOrder(
      container,
      (item) => item.paymentStatus === "paid",
    );
    const cash = findOrder(
      container,
      (item) => item.paymentMethod === "cash",
    );

    const repeated = service.simulateDigitalPayment(paid.id);
    expect(repeated.ok).toBe(false);
    if (!repeated.ok) {
      expect(repeated.error.code).toBe("CONFLICT");
    }

    const cashResult = service.simulateDigitalPayment(cash.id);
    expect(cashResult.ok).toBe(false);
    if (!cashResult.ok) {
      expect(cashResult.error.message).toMatch(/digital/);
    }
  });

  it("menolak order tidak ditemukan dan meneruskan error repository", async () => {
    const container = await setup();
    const service = createPaymentService(container);

    const missing = service.simulateDigitalPayment("pay_tidak_ada");
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.code).toBe("NOT_FOUND");
    }

    container.repositories.payments.getAll = () =>
      err(createError("STORAGE_CORRUPT"));
    const failed = service.simulateDigitalPayment("ord_tidak_ada");
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});

describe("payment transition builders", () => {
  const paidPayment: Payment = {
    id: "pay_1",
    orderId: "ord_1",
    kind: "initial",
    method: "digital_simulated",
    amount: 38_000,
    status: "paid",
    reference: "SIM-0001",
    paidAt: "2026-11-29T02:00:00.000Z",
    createdAt: "2026-11-29T01:00:00.000Z",
  };
  const cashPayment: Payment = {
    id: "pay_2",
    orderId: "ord_2",
    kind: "initial",
    method: "cash",
    amount: 18_000,
    status: "unpaid",
    createdAt: "2026-11-29T01:00:00.000Z",
  };
  const timestamp = "2026-11-29T05:00:00.000Z";

  it("membangun refund dengan mempertahankan referensi simulasi", () => {
    const refunded = buildRefundedPayment(paidPayment, timestamp, "admin");

    expect(refunded.status).toBe("refunded");
    expect(refunded.refundedAt).toBe(timestamp);
    expect(refunded.reference).toBe("SIM-0001");
    expect(refunded.recordedBy).toBe("admin");
    expect(paidPayment.status).toBe("paid");
  });

  it("membangun pembayaran tunai lunas saat pesanan selesai", () => {
    const paid = buildCashPayment(cashPayment, timestamp, "usr_1");

    expect(paid.status).toBe("paid");
    expect(paid.paidAt).toBe(timestamp);
    expect(paid.recordedBy).toBe("usr_1");
    expect(paid.amount).toBe(18_000);
    expect(cashPayment.status).toBe("unpaid");
  });
});
