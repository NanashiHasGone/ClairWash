import { describe, expect, it } from "vitest";
import { buildSeedData, seedIfNeeded } from "@/data/seed";
import { WEIGHT_ADJUSTMENT_POLICY } from "@/lib/constants/adjustment-policy";
import { validateDataIntegrity } from "@/lib/data-integrity";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { jakartaIso, jakartaParts } from "@/lib/utils/date";
import type {
  ClairWashData,
  LaundryService,
  Order,
  Partner,
  User,
} from "@/types/entities";
import { createContainer, type ServiceContainer } from "./container";
import {
  applyOrderTransition,
  approveAdjustment,
  buildWeightAdjustmentPreview,
  createOrder,
  createOrderService,
  getAllowedActions,
  getOrderDetailForAdmin,
  getOrderDetailForCustomer,
  getOrderDetailForPartner,
  getOrderForCustomer,
  listCompletedOrdersForPartner,
  listOrdersForCustomer,
  listOrdersForPartner,
  recordActualWeight,
  rejectAdjustment,
  selectOrderActions,
  transitionOrder,
  type CreateOrderInput,
  type CreateOrderResult,
} from "./order.service";
import { createPaymentService } from "./payment.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup(): Promise<ServiceContainer> {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return container;
}

function findUser(container: ServiceContainer, email: string): User {
  const user = unwrap(container.repositories.users.getAll()).find(
    (item) => item.email === email,
  );
  if (!user) {
    throw new Error(`Pengguna ${email} tidak ditemukan.`);
  }
  return user;
}

function findPartner(container: ServiceContainer, name: string): Partner {
  const partner = unwrap(container.repositories.partners.getAll()).find(
    (item) => item.businessName === name,
  );
  if (!partner) {
    throw new Error(`Mitra ${name} tidak ditemukan.`);
  }
  return partner;
}

function findService(
  container: ServiceContainer,
  partnerId: string,
  name: string,
): LaundryService {
  const service = unwrap(container.repositories.services.getAll()).find(
    (item) => item.partnerId === partnerId && item.name === name,
  );
  if (!service) {
    throw new Error(`Layanan ${name} tidak ditemukan.`);
  }
  return service;
}

function baseInput(container: ServiceContainer): CreateOrderInput {
  const customer = findUser(container, "customer@clairwash.demo");
  const partner = findPartner(container, "Segar Laundry Kampus");
  const service = findService(container, partner.id, "Wash and Iron");
  const address = unwrap(container.repositories.addresses.getAll()).find(
    (item) => item.customerId === customer.id,
  );

  if (!address) {
    throw new Error("Alamat Rani tidak ditemukan.");
  }

  return {
    customerId: customer.id,
    partnerId: partner.id,
    serviceId: service.id,
    estimatedWeightKg: 3.4,
    fulfillmentMethod: "pickup_delivery",
    addressId: address.id,
    scheduledAt: jakartaIso(jakartaParts(seedTime), 1, 10),
    paymentMethod: "digital_simulated",
    notes: "Catatan uji",
  };
}

function submit(
  container: ServiceContainer,
  overrides: Partial<CreateOrderInput> = {},
): Result<CreateOrderResult, AppError> {
  return createOrder(
    { ...baseInput(container), now: seedTime, ...overrides },
    container,
  );
}

function snapshotData(container: ServiceContainer): ClairWashData {
  const settings = unwrap(container.repositories.settings.getAll())[0];
  const meta = unwrap(container.repositories.meta.getAll())[0];

  if (!settings || !meta) {
    throw new Error("Pengaturan atau meta tidak ditemukan.");
  }

  return {
    users: unwrap(container.repositories.users.getAll()),
    credentials: unwrap(container.repositories.credentials.getAll()),
    partners: unwrap(container.repositories.partners.getAll()),
    services: unwrap(container.repositories.services.getAll()),
    addresses: unwrap(container.repositories.addresses.getAll()),
    orders: unwrap(container.repositories.orders.getAll()),
    orderHistory: unwrap(container.repositories.orderHistory.getAll()),
    orderAdjustments: unwrap(container.repositories.orderAdjustments.getAll()),
    payments: unwrap(container.repositories.payments.getAll()),
    notifications: unwrap(container.repositories.notifications.getAll()),
    settings,
    meta,
  };
}

async function pendingOrder(): Promise<Order> {
  const data = await buildSeedData(seedTime);
  const order = data.orders.find(
    (item) => item.status === "pending_partner_confirmation",
  );

  if (!order) {
    throw new Error("Pesanan pending tidak ditemukan pada seed.");
  }

  return order;
}

describe("order service transitions", () => {
  it("mencatat riwayat saat transisi valid", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "confirmed",
      actor: "partner",
      changedBy: "partner",
      now: seedTime,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value.order.status).toBe("confirmed");
    expect(result.value.order.updatedAt).toBe(seedTime.toISOString());
    expect(result.value.history.previousStatus).toBe(
      "pending_partner_confirmation",
    );
    expect(result.value.history.newStatus).toBe("confirmed");
  });

  it("menolak transisi tidak sah dengan pesan Bahasa Indonesia", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "washing",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_TRANSITION");
      expect(result.error.message).toMatch(/tidak diizinkan/);
    }
  });

  it("membatasi aksi berdasarkan aktor", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "confirmed",
      actor: "customer",
    });

    expect(result.ok).toBe(false);
  });

  it("menolak perubahan dari status akhir", async () => {
    const data = await buildSeedData(seedTime);
    const completed = data.orders.find((item) => item.status === "completed");

    if (!completed) {
      throw new Error("Pesanan selesai tidak ditemukan pada seed.");
    }

    const result = applyOrderTransition({
      order: completed,
      to: "washing",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toContain("status akhir");
    }
  });

  it("mewajibkan alasan untuk penolakan", async () => {
    const order = await pendingOrder();
    const result = applyOrderTransition({
      order,
      to: "rejected",
      actor: "partner",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_FAILED");
    }
  });
});

describe("order service createOrder", () => {
  it("membuat pesanan baku dengan angka dan relasi sesuai seed", async () => {
    const container = await setup();
    const result = submit(container);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    const { order, payment, history, notification } = result.value;
    const partner = findPartner(container, "Segar Laundry Kampus");
    const service = findService(container, partner.id, "Wash and Iron");
    const customer = findUser(container, "customer@clairwash.demo");

    expect(order.orderCode).toBe(
      `CW-${jakartaParts(seedTime).year}${String(jakartaParts(seedTime).month).padStart(2, "0")}${String(jakartaParts(seedTime).day).padStart(2, "0")}-0006`,
    );
    expect(order.customerId).toBe(customer.id);
    expect(order.partnerId).toBe(partner.id);
    expect(order.serviceId).toBe(service.id);
    expect(order.customerNameSnapshot).toBe(customer.fullName);
    expect(order.customerPhoneSnapshot).toBe(customer.phone);
    expect(order.partnerNameSnapshot).toBe(partner.businessName);
    expect(order.serviceNameSnapshot).toBe(service.name);
    expect(order.serviceTypeSnapshot).toBe(service.type);
    expect(order.pricePerKgSnapshot).toBe(7_000);
    expect(order.minimumChargeKgSnapshot).toBe(3);
    expect(order.commissionRateSnapshot).toBe(10);
    expect(order.estimatedWeightKg).toBe(3.4);
    expect(order.billableWeightKg).toBe(4);
    expect(order.laundrySubtotal).toBe(28_000);
    expect(order.deliveryFee).toBe(10_000);
    expect(order.totalPrice).toBe(38_000);
    expect(order.commissionAmount).toBe(2_800);
    expect(order.partnerNetAmount).toBe(25_200);
    expect(order.status).toBe("pending_partner_confirmation");
    expect(order.paymentStatus).toBe("unpaid");
    expect(order.pickupAddress?.recipientName).toBe(customer.fullName);
    expect(order.scheduledAt).toBe(jakartaIso(jakartaParts(seedTime), 1, 10));

    expect(history.orderId).toBe(order.id);
    expect(history.previousStatus).toBeNull();
    expect(history.newStatus).toBe("pending_partner_confirmation");
    expect(history.changedBy).toBe("system");
    expect(history.createdAt).toBe(order.createdAt);

    expect(payment.orderId).toBe(order.id);
    expect(payment.method).toBe("digital_simulated");
    expect(payment.amount).toBe(38_000);
    expect(payment.status).toBe("unpaid");
    expect(payment.createdAt).toBe(order.createdAt);

    expect(notification.userId).toBe(partner.ownerId);
    expect(notification.orderId).toBe(order.id);
    expect(notification.message).toContain(order.orderCode);

    expect(snapshotData(container).meta.orderCounter).toBe(6);
    expect(validateDataIntegrity(snapshotData(container)).ok).toBe(true);
  });

  it("menolak mitra nonaktif dan mitra tutup", async () => {
    const container = await setup();
    const partner = findPartner(container, "Segar Laundry Kampus");
    const service = findService(container, partner.id, "Wash and Iron");

    unwrap(
      container.repositories.partners.update({ ...partner, isActive: false }),
    );
    const inactive = submit(container);
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) {
      expect(inactive.error.message).toMatch(/tidak aktif/);
    }

    unwrap(
      container.repositories.partners.update({
        ...partner,
        isActive: true,
        isOpen: false,
      }),
    );
    const closed = submit(container);
    expect(closed.ok).toBe(false);
    if (!closed.ok) {
      expect(closed.error.message).toMatch(/sedang tutup/);
    }

    expect(service.isActive).toBe(true);
  });

  it("menolak layanan nonaktif dan layanan milik mitra lain", async () => {
    const container = await setup();
    const partnerA = findPartner(container, "Segar Laundry Kampus");
    const serviceA = findService(container, partnerA.id, "Wash and Iron");
    const partnerB = findPartner(container, "Bersih Cepat Express");
    const serviceB = findService(container, partnerB.id, "Wash Only");

    unwrap(
      container.repositories.services.update({ ...serviceA, isActive: false }),
    );
    const inactive = submit(container);
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) {
      expect(inactive.error.message).toMatch(/tidak aktif/);
    }

    const foreign = submit(container, { serviceId: serviceB.id });
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error.message).toMatch(/milik mitra/);
    }
  });

  it("menolak pelanggan tidak aktif atau bukan pelanggan", async () => {
    const container = await setup();
    const customer = findUser(container, "customer@clairwash.demo");
    const admin = findUser(container, "admin@clairwash.demo");

    unwrap(
      container.repositories.users.update({ ...customer, status: "inactive" }),
    );
    const inactive = submit(container);
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) {
      expect(inactive.error.code).toBe("FORBIDDEN");
    }

    const wrongRole = submit(container, { customerId: admin.id });
    expect(wrongRole.ok).toBe(false);
  });

  const invalidWeights: Array<[string, unknown]> = [
    ["nol", 0],
    ["negatif", -2],
    ["NaN", Number.NaN],
    ["teks", "3,4"],
    ["di bawah minimum mitra", 1.9],
  ];

  it.each(invalidWeights)("menolak berat %s", async (_label, value) => {
    const container = await setup();
    const result = submit(container, {
      estimatedWeightKg: value as number,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("menolak metode penyerahan yang tidak tersedia", async () => {
    const container = await setup();
    const partnerC = findPartner(container, "Kinclong Home Laundry");
    const serviceC = findService(container, partnerC.id, "Wash Only");

    const result = submit(container, {
      partnerId: partnerC.id,
      serviceId: serviceC.id,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toMatch(/antar-jemput/);
    }
  });

  it("menolak jadwal masa lalu atau di luar jam operasional", async () => {
    const container = await setup();
    const past = submit(container, {
      scheduledAt: jakartaIso(jakartaParts(seedTime), 0, 8),
    });
    expect(past.ok).toBe(false);
    if (!past.ok) {
      expect(past.error.message).toMatch(/masa lalu/);
    }

    const tooEarly = submit(container, {
      scheduledAt: jakartaIso(jakartaParts(seedTime), 1, 6, 30),
    });
    expect(tooEarly.ok).toBe(false);
    if (!tooEarly.ok) {
      expect(tooEarly.error.message).toMatch(/jam operasional/);
    }

    const atClosing = submit(container, {
      scheduledAt: jakartaIso(jakartaParts(seedTime), 1, 21),
    });
    expect(atClosing.ok).toBe(false);

    const atOpening = submit(container, {
      scheduledAt: jakartaIso(jakartaParts(seedTime), 1, 7),
    });
    expect(atOpening.ok).toBe(true);
  });

  it("menolak pickup tanpa alamat, alamat orang lain, dan dua alamat sekaligus", async () => {
    const container = await setup();
    const dimas = findUser(container, "customer2@clairwash.demo");
    const dimasAddress = unwrap(
      container.repositories.addresses.getAll(),
    ).find((item) => item.customerId === dimas.id);

    if (!dimasAddress) {
      throw new Error("Alamat Dimas tidak ditemukan.");
    }

    const missing = createOrder(
      {
        ...baseInput(container),
        addressId: undefined,
        pickupAddress: undefined,
      },
      container,
    );
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.message).toMatch(/alamat/i);
    }

    const foreign = submit(container, { addressId: dimasAddress.id });
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error.message).toMatch(/milik/i);
    }

    const both = createOrder(
      {
        ...baseInput(container),
        pickupAddress: {
          recipientName: "Rani Pratiwi",
          phone: "0812-0000-0001",
          fullAddress: "Jl. Contoh Kampus No. 12",
        },
      },
      container,
    );
    expect(both.ok).toBe(false);
  });

  it("menyimpan salinan alamat baru untuk pickup", async () => {
    const container = await setup();
    const result = createOrder(
      {
        ...baseInput(container),
        now: seedTime,
        addressId: undefined,
        pickupAddress: {
          recipientName: "Rani Pratiwi",
          phone: "0812-0000-0001",
          fullAddress: "Jl. Contoh Kampus No. 12",
          notes: "Dekat gerbang",
        },
      },
      container,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.order.pickupAddress?.fullAddress).toBe(
        "Jl. Contoh Kampus No. 12",
      );
      expect(result.value.order.pickupAddress?.notes).toBe("Dekat gerbang");
    }
  });

  it("mengabaikan angka harga yang dikirim klien", async () => {
    const container = await setup();
    const injected = {
      ...baseInput(container),
      now: seedTime,
      totalPrice: 1,
      commissionRate: 99,
      partnerNetAmount: 2,
    } as CreateOrderInput & {
      totalPrice: number;
      commissionRate: number;
      partnerNetAmount: number;
    };

    const result = createOrder(injected, container);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.order.totalPrice).toBe(38_000);
      expect(result.value.order.commissionRateSnapshot).toBe(10);
      expect(result.value.order.partnerNetAmount).toBe(25_200);
    }
  });

  it("membekukan snapshot walau harga layanan dan komisi diubah", async () => {
    const container = await setup();
    const created = unwrap(submit(container));
    const service = findService(container, created.order.partnerId, "Wash and Iron");
    const settings = unwrap(container.repositories.settings.getAll())[0];

    unwrap(
      container.repositories.services.update({
        ...service,
        pricePerKg: 9_999,
      }),
    );
    expect(settings).toBeDefined();
    if (settings) {
      unwrap(
        container.repositories.settings.update({
          ...settings,
          commissionRate: 50,
        }),
      );
    }

    const saved = unwrap(
      container.repositories.orders.getById(created.order.id),
    );
    expect(saved?.pricePerKgSnapshot).toBe(7_000);
    expect(saved?.commissionRateSnapshot).toBe(10);
    expect(saved?.totalPrice).toBe(38_000);
  });

  it("menghasilkan kode pesanan unik dan berurutan", async () => {
    const container = await setup();
    const first = submit(container);
    const second = submit(container, {
      serviceId: findService(
        container,
        findPartner(container, "Segar Laundry Kampus").id,
        "Wash Only",
      ).id,
    });

    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.value.order.orderCode.endsWith("-0006")).toBe(true);
      expect(second.value.order.orderCode.endsWith("-0007")).toBe(true);
      expect(snapshotData(container).meta.orderCounter).toBe(7);
    }
  });

  it("membatasi akses baca pesanan kepada pemiliknya", async () => {
    const container = await setup();
    const created = unwrap(submit(container));
    const dimas = findUser(container, "customer2@clairwash.demo");

    expect(
      unwrap(
        getOrderForCustomer(
          created.order.id,
          created.order.customerId,
          container,
        ),
      )?.id,
    ).toBe(created.order.id);
    expect(
      unwrap(getOrderForCustomer(created.order.id, dimas.id, container)),
    ).toBeNull();
    expect(
      unwrap(getOrderForCustomer("ord_tidak_ada", created.order.customerId, container)),
    ).toBeNull();
  });

  it("meneruskan kegagalan repository", async () => {
    const container = await setup();
    const input = baseInput(container);
    container.repositories.partners.getAll = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = createOrder(input, container);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});

function findOrderBySuffix(container: ServiceContainer, suffix: string): Order {
  const order = unwrap(container.repositories.orders.getAll()).find((item) =>
    item.orderCode.endsWith(`-${suffix}`),
  );

  if (!order) {
    throw new Error(`Pesanan ${suffix} tidak ditemukan.`);
  }

  return order;
}

function moveToStatus(
  container: ServiceContainer,
  order: Order,
  status: Order["status"],
  changedBy: string,
): void {
  const timestamp = new Date(seedTime.getTime() - 60_000).toISOString();

  unwrap(
    container.repositories.orders.update({
      ...order,
      status,
      updatedAt: timestamp,
    }),
  );
  unwrap(
    container.repositories.orderHistory.create({
      id: "hst_prepared",
      orderId: order.id,
      previousStatus: order.status,
      newStatus: status,
      changedBy,
      createdAt: timestamp,
    }),
  );
}

function advanceToReceived(
  container: ServiceContainer,
  order: Order,
  actorId: string,
): Order {
  let current = order;
  const statuses: Order["status"][] = [
    "confirmed",
    "awaiting_pickup",
    "picked_up",
    "received_at_partner",
  ];

  statuses.forEach((status, index) => {
    const transitioned = unwrap(
      applyOrderTransition({
        order: current,
        to: status,
        actor: "partner",
        changedBy: actorId,
        now: new Date(seedTime.getTime() - 50_000 + (index + 1) * 1_000),
      }),
    );
    unwrap(container.repositories.orders.update(transitioned.order));
    unwrap(
      container.repositories.orderHistory.create({
        ...transitioned.history,
        id: `hst_weight_${index}`,
      }),
    );
    current = transitioned.order;
  });

  return current;
}

async function receivedOrder(): Promise<{
  container: ServiceContainer;
  order: Order;
  partnerUserId: string;
  customerUserId: string;
}> {
  const container = await setup();
  const created = unwrap(
    createOrder({
      ...baseInput(container),
      now: new Date(seedTime.getTime() - 60_000),
    }, container),
  );
  const partner = findPartner(container, "Segar Laundry Kampus");
  const partnerUserId = partner.ownerId;
  const customer = findUser(container, "customer@clairwash.demo");
  const paid = unwrap(
    createPaymentService(container).simulateDigitalPayment(created.order.id, {
      now: new Date(seedTime.getTime() - 55_000),
    }),
  );

  return {
    container,
    order: advanceToReceived(container, paid.order, partnerUserId),
    partnerUserId,
    customerUserId: customer.id,
  };
}

describe("pratinjau penimbangan dan seleksi aksi", () => {
  it("menampilkan total akhir yang sama untuk 3,4 kg menjadi 3,9 kg", async () => {
    const { order } = await receivedOrder();

    const preview = unwrap(buildWeightAdjustmentPreview(order, "3,9"));

    expect(preview.actualWeightKg).toBe(3.9);
    expect(preview.billableWeightKg).toBe(4);
    expect(preview.totalPrice).toBe(38_000);
    expect(preview.differenceAmount).toBe(0);
    expect(preview.result).toBe("naik");
    expect(preview.decision).toBe("diterapkan_otomatis");
    expect(preview.requiresApproval).toBe(false);
  });

  it("menampilkan kekurangan Rp7.000 untuk 4,5 kg dan memerlukan persetujuan", async () => {
    const { order } = await receivedOrder();

    const preview = unwrap(buildWeightAdjustmentPreview(order, "4,5"));

    expect(preview.totalPrice).toBe(45_000);
    expect(preview.differenceAmount).toBe(7_000);
    expect(preview.result).toBe("naik");
    expect(preview.decision).toBe("menunggu");
    expect(preview.requiresApproval).toBe(true);
  });

  it("menampilkan pengembalian Rp7.000 untuk 2,2 kg tanpa persetujuan", async () => {
    const { order } = await receivedOrder();

    const preview = unwrap(buildWeightAdjustmentPreview(order, 2.2));

    expect(preview.totalPrice).toBe(31_000);
    expect(preview.differenceAmount).toBe(-7_000);
    expect(preview.result).toBe("turun");
    expect(preview.decision).toBe("diterapkan_otomatis");
    expect(preview.requiresApproval).toBe(false);
  });

  it("menolak berat timbangan yang bukan angka positif", async () => {
    const { order } = await receivedOrder();
    const invalid = buildWeightAdjustmentPreview(order, "tidak ada angka");

    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("mengubah pratinjau saat ambang di adjustment-policy diubah tanpa mengubah komponen", async () => {
    const { order } = await receivedOrder();
    const originalThreshold = WEIGHT_ADJUSTMENT_POLICY.approvalThresholdPercent;

    try {
      Object.assign(WEIGHT_ADJUSTMENT_POLICY, {
        approvalThresholdPercent: 50,
      });
      const preview = unwrap(buildWeightAdjustmentPreview(order, 4.5));
      expect(preview.requiresApproval).toBe(false);
      expect(preview.decision).toBe("diterapkan_otomatis");
    } finally {
      Object.assign(WEIGHT_ADJUSTMENT_POLICY, {
        approvalThresholdPercent: originalThreshold,
      });
    }

    const restored = unwrap(buildWeightAdjustmentPreview(order, 4.5));
    expect(restored.requiresApproval).toBe(true);
  });

  it("menyembunyikan tombol mulai cuci sampai berat aktual dicatat", async () => {
    const { order } = await receivedOrder();

    expect(
      getAllowedActions(order, "partner").map((action) => action.type),
    ).toContain("start_washing");
    expect(selectOrderActions(order, "partner").map((action) => action.type)).toEqual(
      ["record_weight"],
    );
  });

  it("memulihkan tombol mulai cuci saat penimbangan nonaktif", async () => {
    const { order } = await receivedOrder();

    expect(
      selectOrderActions(order, "partner", { weighingEnabled: false }).map(
        (action) => action.type,
      ),
    ).toEqual(["start_washing"]);
  });
});

describe("weight adjustment service", () => {
  it("mencatat berat tanpa perubahan harga dan tanpa top_up", async () => {
    const { container, order, partnerUserId, customerUserId } =
      await receivedOrder();

    const result = unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: "3,9",
          now: seedTime,
        },
        container,
      ),
    );

    expect(result.order.status).toBe("washing");
    expect(result.order.actualWeightKg).toBe(3.9);
    expect(result.order.totalPrice).toBe(38_000);
    expect(result.adjustment.result).toBe("naik");
    expect(result.adjustment.decision).toBe("diterapkan_otomatis");
    expect(result.adjustment.differenceAmount).toBe(0);
    expect(result.payments).toHaveLength(1);

    const detail = unwrap(
      getOrderDetailForCustomer(order.id, customerUserId, container),
    );
    expect(detail?.adjustment?.id).toBe(result.adjustment.id);
    expect(detail?.payments).toHaveLength(1);
  });

  it("menunggu persetujuan untuk kenaikan di atas ambang sebelum mencuci", async () => {
    const { container, order, partnerUserId } = await receivedOrder();

    const result = unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 4.5,
          now: seedTime,
        },
        container,
      ),
    );

    expect(result.order.status).toBe("awaiting_customer_approval");
    expect(result.order.totalPrice).toBe(38_000);
    expect(result.order.actualWeightKg).toBe(4.5);
    expect(result.adjustment.adjustedTotalPrice).toBe(45_000);
    expect(result.adjustment.differenceAmount).toBe(7_000);
    expect(result.adjustment.decision).toBe("menunggu");
    expect(result.payments).toHaveLength(1);
    expect(
      unwrap(container.repositories.orderAdjustments.getAll()),
    ).toHaveLength(1);

    const blocked = transitionOrder(
      {
        orderId: order.id,
        to: "washing",
        actor: "partner",
        userId: partnerUserId,
      },
      container,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error.code).toBe("INVALID_TRANSITION");
    }
  });

  it("menyetujui penyesuaian, membuat top_up, dan melanjutkan pencucian", async () => {
    const { container, order, partnerUserId, customerUserId } =
      await receivedOrder();
    unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 4.5,
          now: seedTime,
        },
        container,
      ),
    );

    const actions = getAllowedActions(
      unwrap(container.repositories.orders.getById(order.id)) ?? order,
      "customer",
    );
    expect(actions.map((item) => item.type)).toEqual([
      "cancel",
      "approve_adjustment_wash",
    ]);
    expect(actions.find((item) => item.type === "cancel")?.label).toBe(
      "Tolak Penyesuaian",
    );

    const result = unwrap(
      approveAdjustment(
        { orderId: order.id, actorId: customerUserId, now: seedTime },
        container,
      ),
    );

    expect(result.order.status).toBe("washing");
    expect(result.order.totalPrice).toBe(45_000);
    expect(result.order.laundrySubtotal).toBe(35_000);
    expect(result.order.commissionAmount).toBe(3_500);
    expect(result.order.partnerNetAmount).toBe(31_500);
    expect(result.order.paymentStatus).toBe("unpaid");
    expect(result.adjustment.decision).toBe("disetujui");
    const topUp = result.payments.find((item) => item.kind === "top_up");
    expect(topUp).toMatchObject({
      amount: 7_000,
      status: "unpaid",
      reference: "TOP-0006",
    });
  });

  it("menolak penyesuaian, membatalkan pesanan, dan merefund pembayaran", async () => {
    const { container, order, partnerUserId, customerUserId } =
      await receivedOrder();
    unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 4.5,
          now: seedTime,
        },
        container,
      ),
    );

    const result = unwrap(
      rejectAdjustment(
        { orderId: order.id, actorId: customerUserId, now: seedTime },
        container,
      ),
    );

    expect(result.order.status).toBe("cancelled");
    expect(result.order.totalPrice).toBe(38_000);
    expect(result.adjustment.decision).toBe("ditolak");
    expect(result.payment.status).toBe("refunded");
    expect(
      unwrap(container.repositories.orderHistory.getAll()).some(
        (item) => item.orderId === order.id && item.newStatus === "cancelled",
      ),
    ).toBe(true);
  });

  it("menurunkan harga otomatis dan mencatat pengembalian sebagian", async () => {
    const { container, order, partnerUserId } = await receivedOrder();

    const result = unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 2.2,
          now: seedTime,
        },
        container,
      ),
    );

    expect(result.order.status).toBe("washing");
    expect(result.order.totalPrice).toBe(31_000);
    expect(result.order.laundrySubtotal).toBe(21_000);
    expect(result.adjustment.result).toBe("turun");
    expect(result.adjustment.differenceAmount).toBe(-7_000);
    expect(result.adjustment.decision).toBe("diterapkan_otomatis");
    const refund = result.payments.find((item) => item.kind === "partial_refund");
    expect(refund).toMatchObject({
      amount: 7_000,
      status: "refunded",
      reference: "REF-0006",
    });
    expect(result.order.paymentStatus).toBe("paid");
  });

  it("memakai snapshot tarif dan komisi yang dibekukan saat pesanan dibuat", async () => {
    const { container, order, partnerUserId } = await receivedOrder();
    const service = unwrap(container.repositories.services.getById(order.serviceId));
    if (!service) {
      throw new Error("Layanan pesanan tidak ditemukan.");
    }
    unwrap(
      container.repositories.services.update({
        ...service,
        pricePerKg: 99_000,
      }),
    );
    const settings = unwrap(container.repositories.settings.getAll())[0];
    unwrap(
      container.repositories.settings.update({
        ...settings,
        commissionRate: 50,
      }),
    );

    const result = unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 4.5,
          now: seedTime,
        },
        container,
      ),
    );

    expect(result.adjustment.adjustedTotalPrice).toBe(45_000);
    expect(result.adjustment.differenceAmount).toBe(7_000);
  });

  it("mengizinkan override kebijakan untuk menonaktifkan persetujuan", async () => {
    const { container, order, partnerUserId } = await receivedOrder();

    const result = unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 4.5,
          policy: { approvalThresholdPercent: 50 },
          now: seedTime,
        },
        container,
      ),
    );

    expect(result.order.status).toBe("washing");
    expect(result.adjustment.decision).toBe("diterapkan_otomatis");
    expect(result.adjustment.requiredApproval).toBe(false);
  });

  it("menolak aksi dari aktor dan status yang tidak sah", async () => {
    const { container, order, partnerUserId, customerUserId } =
      await receivedOrder();
    const otherPartner = findUser(container, "partner-b@clairwash.demo");

    expect(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: customerUserId,
          actualWeightKg: 4,
          now: seedTime,
        },
        container,
      ).ok,
    ).toBe(false);
    expect(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: otherPartner.id,
          actualWeightKg: 4,
          now: seedTime,
        },
        container,
      ).ok,
    ).toBe(false);
    expect(
      approveAdjustment(
        { orderId: order.id, actorId: customerUserId, now: seedTime },
        container,
      ).ok,
    ).toBe(false);

    unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 3.9,
          now: seedTime,
        },
        container,
      ),
    );
    const duplicate = recordActualWeight(
      {
        orderId: order.id,
        actorId: partnerUserId,
        actualWeightKg: 4,
        now: seedTime,
      },
      container,
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error.code).toBe("CONFLICT");
    }
  });

  it("menolak berat di luar batas dan status yang sudah diproses", async () => {
    const { container, order, partnerUserId } = await receivedOrder();

    const tooHeavy = recordActualWeight(
      {
        orderId: order.id,
        actorId: partnerUserId,
        actualWeightKg: 101,
        now: seedTime,
      },
      container,
    );
    expect(tooHeavy.ok).toBe(false);
    if (!tooHeavy.ok) {
      expect(tooHeavy.error.code).toBe("VALIDATION_FAILED");
    }

    unwrap(
      recordActualWeight(
        {
          orderId: order.id,
          actorId: partnerUserId,
          actualWeightKg: 3.9,
          now: seedTime,
        },
        container,
      ),
    );
    const advance = recordActualWeight(
      {
        orderId: order.id,
        actorId: partnerUserId,
        actualWeightKg: 4,
        now: seedTime,
      },
      container,
    );
    expect(advance.ok).toBe(false);
  });
});

describe("transitionOrder", () => {
  it("membatalkan pesanan digital paid dan mencatat refund serta notifikasi", async () => {
    const container = await setup();
    const order = findOrderBySuffix(container, "0004");
    const customer = findUser(container, "customer@clairwash.demo");
    const partner = unwrap(container.repositories.partners.getAll()).find(
      (item) => item.id === order.partnerId,
    );
    const historyBefore = unwrap(container.repositories.orderHistory.getAll()).length;
    const notificationsBefore = unwrap(
      container.repositories.notifications.getAll(),
    ).length;

    const result = transitionOrder(
      {
        orderId: order.id,
        to: "cancelled",
        actor: "customer",
        userId: customer.id,
        note: "Tidak jadi",
        now: seedTime,
      },
      container,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    const updated = result.value.order;
    const payment = result.value.payment;
    expect(updated.status).toBe("cancelled");
    expect(updated.paymentStatus).toBe("refunded");
    expect(updated.cancellationReason).toBe("Tidak jadi");
    expect(updated.cancelledBy).toBe(customer.id);
    expect(payment.status).toBe("refunded");
    expect(payment.refundedAt).toBe(seedTime.toISOString());
    expect(payment.reference).toBe("SIM-0004");
    expect(result.value.history.previousStatus).toBe(
      "pending_partner_confirmation",
    );
    expect(result.value.history.newStatus).toBe("cancelled");
    expect(result.value.history.changedBy).toBe(customer.id);
    expect(unwrap(container.repositories.orderHistory.getAll()).length).toBe(
      historyBefore + 1,
    );

    const notifications = unwrap(container.repositories.notifications.getAll());
    expect(notifications.length).toBe(notificationsBefore + 2);
    expect(notifications.some((item) => item.userId === customer.id)).toBe(true);
    expect(
      partner && notifications.some((item) => item.userId === partner.ownerId),
    ).toBe(true);
    expect(validateDataIntegrity(snapshotData(container)).ok).toBe(true);
  });

  it("mengizinkan pembatalan customer tanpa alasan tetapi mewajibkan alasan admin", async () => {
    const customerContainer = await setup();
    const customer = findUser(customerContainer, "customer@clairwash.demo");
    const withoutNote = transitionOrder(
      {
        orderId: findOrderBySuffix(customerContainer, "0004").id,
        to: "cancelled",
        actor: "customer",
        userId: customer.id,
      },
      customerContainer,
    );
    expect(withoutNote.ok).toBe(true);

    const adminContainer = await setup();
    const admin = findUser(adminContainer, "admin@clairwash.demo");
    const adminWithoutNote = transitionOrder(
      {
        orderId: findOrderBySuffix(adminContainer, "0004").id,
        to: "cancelled",
        actor: "admin",
        userId: admin.id,
      },
      adminContainer,
    );
    expect(adminWithoutNote.ok).toBe(false);
    if (!adminWithoutNote.ok) {
      expect(adminWithoutNote.error.code).toBe("VALIDATION_FAILED");
    }

    const adminWithNote = transitionOrder(
      {
        orderId: findOrderBySuffix(adminContainer, "0004").id,
        to: "cancelled",
        actor: "admin",
        userId: admin.id,
        note: "Admin membatalkan",
      },
      adminContainer,
    );
    expect(adminWithNote.ok).toBe(true);
  });

  it("menolak aktor yang tidak memiliki akses atau peran salah", async () => {
    const container = await setup();
    const order = findOrderBySuffix(container, "0004");
    const otherCustomer = findUser(container, "customer2@clairwash.demo");
    const owner = findUser(container, "partner-a@clairwash.demo");

    const foreign = transitionOrder(
      {
        orderId: order.id,
        to: "cancelled",
        actor: "customer",
        userId: otherCustomer.id,
      },
      container,
    );
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error.code).toBe("FORBIDDEN");
    }

    const wrongRole = transitionOrder(
      {
        orderId: order.id,
        to: "cancelled",
        actor: "customer",
        userId: owner.id,
      },
      container,
    );
    expect(wrongRole.ok).toBe(false);
    if (!wrongRole.ok) {
      expect(wrongRole.error.code).toBe("FORBIDDEN");
    }
  });

  it("menolak transisi di luar tabel dan dari status akhir", async () => {
    const container = await setup();
    const completed = findOrderBySuffix(container, "0001");
    const customer = findUser(container, "customer@clairwash.demo");

    const terminal = transitionOrder(
      {
        orderId: completed.id,
        to: "washing",
        actor: "customer",
        userId: customer.id,
      },
      container,
    );
    expect(terminal.ok).toBe(false);
    if (!terminal.ok) {
      expect(terminal.error.code).toBe("INVALID_TRANSITION");
    }

    const invalid = transitionOrder(
      {
        orderId: findOrderBySuffix(container, "0004").id,
        to: "ready",
        actor: "customer",
        userId: customer.id,
      },
      container,
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error.code).toBe("INVALID_TRANSITION");
    }
  });

  it("menandai pembayaran tunai lunas saat customer mengonfirmasi pesanan selesai", async () => {
    const container = await setup();
    const order = findOrderBySuffix(container, "0002");
    const customer = findUser(container, "customer2@clairwash.demo");
    const partner = findUser(container, "partner-b@clairwash.demo");
    moveToStatus(container, order, "out_for_delivery", partner.id);

    const result = transitionOrder(
      {
        orderId: order.id,
        to: "completed",
        actor: "customer",
        userId: customer.id,
        now: seedTime,
      },
      container,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value.order.status).toBe("completed");
    expect(result.value.order.paymentStatus).toBe("paid");
    expect(result.value.order.completedAt).toBe(seedTime.toISOString());
    expect(result.value.payment.status).toBe("paid");
    expect(result.value.payment.paidAt).toBe(seedTime.toISOString());
    expect(validateDataIntegrity(snapshotData(container)).ok).toBe(true);
  });

  it("melarang customer menyelesaikan pesanan drop-off yang menunggu diambil", async () => {
    const container = await setup();
    const order = findOrderBySuffix(container, "0003");
    const siti = findUser(container, "customer3@clairwash.demo");

    const result = transitionOrder(
      {
        orderId: order.id,
        to: "completed",
        actor: "customer",
        userId: siti.id,
      },
      container,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_TRANSITION");
    }
  });
});

describe("getAllowedActions", () => {
  it("hanya menghasilkan aksi customer yang diizinkan tabel", async () => {
    const container = await setup();
    const pending = findOrderBySuffix(container, "0004");
    expect(getAllowedActions(pending, "customer").map((item) => item.type)).toEqual([
      "cancel",
    ]);

    const cashOrder = findOrderBySuffix(container, "0002");
    const partner = findUser(container, "partner-b@clairwash.demo");
    moveToStatus(container, cashOrder, "out_for_delivery", partner.id);
    const deliveryOrder = findOrderBySuffix(container, "0002");
    expect(
      getAllowedActions(deliveryOrder, "customer").map((item) => item.type),
    ).toEqual(["confirm_received"]);

    const completed = findOrderBySuffix(container, "0001");
    expect(getAllowedActions(completed, "customer")).toEqual([]);

    const receivedContainer = await setup();
    const receivedOrder = findOrderBySuffix(receivedContainer, "0002");
    moveToStatus(
      receivedContainer,
      receivedOrder,
      "received_at_partner",
      partner.id,
    );
    expect(
      getAllowedActions(
        findOrderBySuffix(receivedContainer, "0002"),
        "customer",
      ),
    ).toEqual([]);
  });

  it("menyediakan aksi partner dan admin dari tabel yang sama", async () => {
    const container = await setup();
    const pending = findOrderBySuffix(container, "0004");

    const partnerActions = getAllowedActions(pending, "partner");
    expect(partnerActions.map((item) => item.type)).toEqual([
      "confirm",
      "reject",
    ]);
    expect(partnerActions.find((item) => item.to === "rejected")?.requiresNote).toBe(
      true,
    );

    const adminActions = getAllowedActions(pending, "admin");
    expect(adminActions.map((item) => item.type)).toEqual(["cancel"]);
    expect(adminActions[0].requiresNote).toBe(true);
  });
});

describe("customer order queries", () => {
  it("mendaftarkan pesanan milik customer dengan urutan terbaru", async () => {
    const container = await setup();
    const rani = findUser(container, "customer@clairwash.demo");
    const dimas = findUser(container, "customer2@clairwash.demo");

    expect(
      unwrap(listOrdersForCustomer(rani.id, container)).map(
        (item) => item.orderCode,
      ),
    ).toEqual([
      expect.stringContaining("-0004"),
      expect.stringContaining("-0001"),
    ]);
    // Seed 0002 dibuat satu hari lebih baru dari 0005 meski nomornya lebih kecil.
    expect(
      unwrap(listOrdersForCustomer(dimas.id, container)).map(
        (item) => item.orderCode,
      ),
    ).toEqual([
      expect.stringContaining("-0002"),
      expect.stringContaining("-0005"),
    ]);
  });

  it("mengambil detail lengkap hanya untuk pemilik pesanan", async () => {
    const container = await setup();
    const rani = findUser(container, "customer@clairwash.demo");
    const dimas = findUser(container, "customer2@clairwash.demo");
    const order = findOrderBySuffix(container, "0001");

    const detail = unwrap(
      getOrderDetailForCustomer(order.id, rani.id, container),
    );
    expect(detail?.order.orderCode).toBe(order.orderCode);
    expect(detail?.payment?.status).toBe("paid");
    expect(detail?.payments).toHaveLength(1);
    expect(detail?.adjustment).toBeNull();
    expect(detail?.history).toHaveLength(11);
    expect(detail?.partner?.businessName).toBe("Segar Laundry Kampus");

    expect(
      unwrap(getOrderDetailForCustomer(order.id, dimas.id, container)),
    ).toBeNull();
    expect(
      unwrap(getOrderDetailForCustomer("ord_tidak_ada", rani.id, container)),
    ).toBeNull();
  });

  it("mengambil detail pesanan mana pun untuk admin aktif", async () => {
    const container = await setup();
    const admin = unwrap(container.repositories.users.getAll()).find(
      (user) => user.role === "admin",
    );
    const rani = findUser(container, "customer@clairwash.demo");
    const order = findOrderBySuffix(container, "0002");

    expect(admin).toBeDefined();
    if (!admin) {
      return;
    }

    const detail = unwrap(getOrderDetailForAdmin(order.id, admin.id, container));
    expect(detail?.order.orderCode).toBe(order.orderCode);
    expect(detail?.order.customerNameSnapshot).not.toBe(rani.fullName);
    expect(detail?.payments.length).toBeGreaterThan(0);
    expect(
      getOrderDetailForAdmin(order.id, rani.id, container).ok,
    ).toBe(false);
  });
});

describe("customer snapshot sync", () => {
  it("menyelaraskan snapshot identitas pelanggan pada semua pesanannya", async () => {
    const container = await setup();
    const rani = findUser(container, "customer@clairwash.demo");
    const service = createOrderService(container);
    unwrap(
      container.repositories.users.update({
        ...rani,
        fullName: "Rani Pratiwi Update",
        phone: "081299990001",
      }),
    );

    const count = unwrap(
      service.syncCustomerSnapshots({
        customerId: rani.id,
        fullName: "Rani Pratiwi Update",
        phone: "081299990001",
      }),
    );

    expect(count).toBe(2);
    const orders = unwrap(container.repositories.orders.getAll()).filter(
      (order) => order.customerId === rani.id,
    );
    expect(
      orders.every(
        (order) =>
          order.customerNameSnapshot === "Rani Pratiwi Update" &&
          order.customerPhoneSnapshot === "081299990001",
      ),
    ).toBe(true);
    expect(validateDataIntegrity(snapshotData(container)).ok).toBe(true);
  });

  it("tidak mengubah pesanan pelanggan lain dan menolak input tidak valid", async () => {
    const container = await setup();
    const rani = findUser(container, "customer@clairwash.demo");
    const dimas = findUser(container, "customer2@clairwash.demo");
    const service = createOrderService(container);
    const before = unwrap(container.repositories.orders.getAll()).filter(
      (order) => order.customerId === dimas.id,
    );

    expect(
      unwrap(
        service.syncCustomerSnapshots({
          customerId: rani.id,
          fullName: "Rani Pratiwi",
          phone: rani.phone,
        }),
      ),
    ).toBe(0);

    const invalid = service.syncCustomerSnapshots({
      customerId: rani.id,
      fullName: "R",
      phone: "123",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error.code).toBe("VALIDATION_FAILED");
    }

    const after = unwrap(container.repositories.orders.getAll()).filter(
      (order) => order.customerId === dimas.id,
    );
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
  });
});

describe("partner order operations", () => {
  it("mendaftarkan dan mengambil detail pesanan sesuai owner mitra", async () => {
    const container = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const ownerB = findUser(container, "partner-b@clairwash.demo");
    const customer = findUser(container, "customer@clairwash.demo");
    const orderA = findOrderBySuffix(container, "0001");
    const orderB = findOrderBySuffix(container, "0004");

    expect(
      unwrap(listOrdersForPartner(ownerA.id, container)).map((item) =>
        item.orderCode.slice(-4),
      ),
    ).toEqual(["0005", "0001"]);
    expect(
      unwrap(listOrdersForPartner(ownerB.id, container)).map((item) =>
        item.orderCode.slice(-4),
      ),
    ).toEqual(["0004", "0002"]);

    const detail = unwrap(
      getOrderDetailForPartner(orderB.id, ownerB.id, container),
    );
    expect(detail?.order.id).toBe(orderB.id);
    expect(detail?.payment?.status).toBe("paid");
    expect(detail?.partner?.ownerId).toBe(ownerB.id);

    expect(
      unwrap(getOrderDetailForPartner(orderB.id, ownerA.id, container)),
    ).toBeNull();
    expect(
      getOrderDetailForPartner(orderA.id, customer.id, container).ok,
    ).toBe(false);
  });

  it("hanya mengembalikan pesanan selesai milik mitra", async () => {
    const container = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const ownerB = findUser(container, "partner-b@clairwash.demo");
    const completedA = unwrap(
      listCompletedOrdersForPartner(ownerA.id, container),
    );

    expect(completedA.map((order) => order.orderCode.slice(-4))).toEqual([
      "0001",
    ]);
    expect(completedA.every((order) => order.status === "completed")).toBe(
      true,
    );
    expect(unwrap(listCompletedOrdersForPartner(ownerB.id, container))).toEqual(
      [],
    );
  });

  it("menolak aksi partner tanpa alasan dan menyimpan alasan penolakan", async () => {
    const container = await setup();
    const ownerB = findUser(container, "partner-b@clairwash.demo");
    const order = findOrderBySuffix(container, "0004");

    const invalid = transitionOrder(
      {
        orderId: order.id,
        to: "rejected",
        actor: "partner",
        userId: ownerB.id,
      },
      container,
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error.code).toBe("VALIDATION_FAILED");
    }

    const rejected = unwrap(
      transitionOrder(
        {
          orderId: order.id,
          to: "rejected",
          actor: "partner",
          userId: ownerB.id,
          note: "Kapasitas penjemputan penuh.",
        },
        container,
      ),
    );
    expect(rejected.order.status).toBe("rejected");
    expect(rejected.order.rejectionReason).toBe("Kapasitas penjemputan penuh.");
    expect(rejected.payment.status).toBe("refunded");
    expect(
      unwrap(container.repositories.orderHistory.getAll()).some(
        (item) =>
          item.orderId === order.id && item.note === "Kapasitas penjemputan penuh.",
      ),
    ).toBe(true);
  });

  it("menandai pesanan tunai lunas saat selesai walau mitra nonaktif", async () => {
    const container = await setup();
    const ownerB = findUser(container, "partner-b@clairwash.demo");
    const order = findOrderBySuffix(container, "0002");
    const partnerB = findPartner(container, "Bersih Cepat Express");

    moveToStatus(container, order, "awaiting_customer_pickup", ownerB.id);
    unwrap(
      container.repositories.partners.update({ ...partnerB, isActive: false }),
    );

    const completed = unwrap(
      transitionOrder(
        {
          orderId: order.id,
          to: "completed",
          actor: "partner",
          userId: ownerB.id,
        },
        container,
      ),
    );
    expect(completed.order.status).toBe("completed");
    expect(completed.order.paymentStatus).toBe("paid");
    expect(completed.payment.status).toBe("paid");
    expect(
      validateDataIntegrity(snapshotData(container)).ok,
    ).toBe(true);
  });
});
