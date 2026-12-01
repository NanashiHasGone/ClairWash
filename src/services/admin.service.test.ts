import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { nowIso } from "@/lib/utils/date";
import type { Order, OrderAdjustment, Partner, User } from "@/types/entities";
import { createAdminService } from "./admin.service";
import { createContainer, type ServiceContainer } from "./container";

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

function findUserByRole(container: ServiceContainer, role: User["role"]): User {
  const user = unwrap(container.repositories.users.getAll()).find(
    (item) => item.role === role,
  );

  if (!user) {
    throw new Error(`Pengguna ${role} tidak ditemukan.`);
  }

  return user;
}

function findPartnerByOwner(container: ServiceContainer, ownerId: string): Partner {
  const partner = unwrap(container.repositories.partners.getAll()).find(
    (item) => item.ownerId === ownerId,
  );

  if (!partner) {
    throw new Error(`Mitra untuk ${ownerId} tidak ditemukan.`);
  }

  return partner;
}

function findOrder(container: ServiceContainer, sequence: string): Order {
  const order = unwrap(container.repositories.orders.getAll()).find((item) =>
    item.orderCode.endsWith(`-${sequence}`),
  );

  if (!order) {
    throw new Error(`Pesanan ${sequence} tidak ditemukan.`);
  }

  return order;
}

function addAdjustment(container: ServiceContainer, order: Order): OrderAdjustment {
  const adjustment: OrderAdjustment = {
    id: "adj_admin_test",
    orderId: order.id,
    estimatedWeightKg: order.estimatedWeightKg,
    actualWeightKg: 4,
    previousTotalPrice: order.totalPrice,
    adjustedTotalPrice: order.totalPrice,
    differenceAmount: 0,
    result: "naik",
    decision: "diterapkan_otomatis",
    requiredApproval: false,
    recordedBy: findUserByRole(container, "partner").id,
    decidedBy: findUserByRole(container, "partner").id,
    createdAt: nowIso(seedTime),
    decidedAt: nowIso(seedTime),
  };
  unwrap(container.repositories.orderAdjustments.create(adjustment));
  return adjustment;
}

describe("admin service", () => {
  it("mengagregasi statistik hanya dari pesanan selesai", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const stats = unwrap(createAdminService(container).getDashboardStats(admin.id));

    expect(stats).toMatchObject({
      totalOrders: 5,
      activeOrders: 3,
      completedOrders: 1,
      awaitingApprovalOrders: 0,
      totalTransactionValue: 38_000,
      commissionTotal: 2_800,
      partnerNetTotal: 25_200,
      deliveryTotal: 10_000,
    });
  });

  it("menolak aksi dari aktor bukan admin", async () => {
    const container = await setup();
    const partner = findUserByRole(container, "partner");
    const service = createAdminService(container);

    expect(service.getDashboardStats(partner.id).ok).toBe(false);
    expect(service.listOrders(partner.id).ok).toBe(false);
    expect(service.listPartners(partner.id).ok).toBe(false);
    expect(service.exportData(partner.id).ok).toBe(false);
    expect(service.getSettings(partner.id).ok).toBe(false);
  });

  it("detail admin melihat pesanan apa pun beserta penyesuaiannya", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const order = findOrder(container, "0001");
    const adjustment = addAdjustment(container, order);
    const detail = unwrap(
      createAdminService(container).getOrderDetail(order.id, admin.id),
    );

    expect(detail?.order.orderCode).toBe(order.orderCode);
    expect(detail?.adjustment?.id).toBe(adjustment.id);
    expect(detail?.adjustments.map((item) => item.id)).toEqual([adjustment.id]);
    expect(detail?.payments.length).toBeGreaterThan(0);
    expect(detail?.history.length).toBeGreaterThan(0);
  });

  it("mengubah status aktif mitra", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const owner = findUserByRole(container, "partner");
    const partner = findPartnerByOwner(container, owner.id);
    const service = createAdminService(container);
    const row = unwrap(service.listPartners(admin.id)).find(
      (item) => item.partner.id === partner.id,
    );

    expect(row?.ownerName).toBe(owner.fullName);
    expect(row?.ownerEmail).toBe(owner.email);

    const updated = unwrap(service.setPartnerActive(admin.id, partner.id, false));
    expect(updated.isActive).toBe(false);
    expect(
      unwrap(container.repositories.partners.getById(partner.id))?.isActive,
    ).toBe(false);

    unwrap(service.setPartnerActive(admin.id, partner.id, true));
    expect(
      unwrap(container.repositories.partners.getById(partner.id))?.isActive,
    ).toBe(true);
  });

  it("mengubah status aktif pelanggan dan menolak akun bukan pelanggan", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const customer = findUserByRole(container, "customer");
    const service = createAdminService(container);
    const row = unwrap(service.listCustomers(admin.id)).find(
      (item) => item.user.id === customer.id,
    );

    expect(row?.orderCount).toBeGreaterThan(0);

    const updated = unwrap(service.setUserActive(admin.id, customer.id, false));
    expect(updated.status).toBe("inactive");
    expect(
      unwrap(container.repositories.users.getAll()).find(
        (item) => item.id === customer.id,
      )?.status,
    ).toBe("inactive");
    expect(service.setUserActive(admin.id, admin.id, false).ok).toBe(false);
  });

  it("merangkum pembayaran dan menandai yang unpaid menjadi lunas", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const service = createAdminService(container);
    const overview = unwrap(service.getPaymentOverview(admin.id));

    expect(overview.rows).toHaveLength(5);
    expect(overview.paidCount).toBe(2);
    expect(overview.unpaidCount).toBe(2);
    expect(overview.refundedCount).toBe(1);
    expect(overview.commissionTotal).toBe(2_800);

    const unpaid = overview.rows.find(
      (row) => row.payment.status === "unpaid" && row.payment.kind === "initial",
    );
    expect(unpaid).toBeDefined();
    if (!unpaid) {
      return;
    }

    const paid = unwrap(service.markPaymentPaid(admin.id, unpaid.payment.id));
    expect(paid.status).toBe("paid");
    expect(paid.paidAt).toBeDefined();
    expect(paid.recordedBy).toBe(admin.id);
    expect(
      unwrap(container.repositories.orders.getById(unpaid.payment.orderId))
        ?.paymentStatus,
    ).toBe("paid");
    expect(service.markPaymentPaid(admin.id, paid.id).ok).toBe(false);
  });

  it("menyimpan pengaturan baru tanpa mengubah snapshot pesanan lama", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const order = findOrder(container, "0001");
    const service = createAdminService(container);

    const updated = unwrap(
      service.updateSettings(admin.id, {
        commissionRate: 12.5,
        serviceFee: 1_000,
        platformName: "ClairWash Demo",
        supportPhone: "0812-0000-0008",
        operatingArea: "Palangka Raya",
      }),
    );

    expect(updated.commissionRate).toBe(12.5);
    expect(unwrap(service.getSettings(admin.id)).platformName).toBe("ClairWash Demo");
    expect(
      unwrap(container.repositories.orders.getById(order.id))?.commissionRateSnapshot,
    ).toBe(order.commissionRateSnapshot);
    expect(
      service.updateSettings(admin.id, {
        commissionRate: 101,
        serviceFee: 0,
        platformName: "ClairWash",
        supportPhone: "0812-0000-0007",
        operatingArea: "Palangka Raya",
      }).ok,
    ).toBe(false);
  });

  it("ekspor, impor, dan reset mencakup order-adjustments", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const order = findOrder(container, "0001");
    const adjustment = addAdjustment(container, order);
    const service = createAdminService(container);
    const exported = unwrap(service.exportData(admin.id));
    const json = JSON.stringify(exported);

    expect(JSON.parse(json).orderAdjustments).toHaveLength(1);

    unwrap(await service.resetDemoData(admin.id));
    expect(unwrap(container.repositories.orderAdjustments.getAll())).toHaveLength(0);

    const activeAdmin = findUserByRole(container, "admin");
    const imported = unwrap(service.importData(activeAdmin.id, json));
    expect(imported.orderAdjustments[0]?.id).toBe(adjustment.id);
    expect(
      unwrap(container.repositories.orderAdjustments.getById(adjustment.id))?.id,
    ).toBe(adjustment.id);
  });

  it("menolak impor rusak dan skema yang tidak didukung", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const service = createAdminService(container);
    const exported = unwrap(service.exportData(admin.id));

    expect(service.importData(admin.id, "{").ok).toBe(false);
    expect(service.importData(admin.id, JSON.stringify({ orders: [] })).ok).toBe(false);
    expect(
      service.importData(
        admin.id,
        JSON.stringify({ ...exported, meta: { ...exported.meta, schemaVersion: 1 } }),
      ).ok,
    ).toBe(false);
  });

  it("restore seed tidak menimpa data yang sudah ada", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    const service = createAdminService(container);
    const customer = findUserByRole(container, "customer");

    unwrap(service.setUserActive(admin.id, customer.id, false));
    expect(unwrap(await service.restoreSeedIfNeeded(admin.id))).toBe(false);
    expect(
      unwrap(container.repositories.users.getById(customer.id))?.status,
    ).toBe("inactive");
  });

  it("meneruskan error repository", async () => {
    const container = await setup();
    const admin = findUserByRole(container, "admin");
    container.repositories.orders.getAll = () =>
      err(createError("STORAGE_CORRUPT"));
    const result = createAdminService(container).getDashboardStats(admin.id);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
