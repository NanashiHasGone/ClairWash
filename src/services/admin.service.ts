import type { ZodError } from "zod";
import { seedIfNeeded, resetDemoData as resetSeedData } from "@/data/seed";
import { requireAdmin } from "@/lib/auth/permissions";
import { isTerminalStatus } from "@/lib/constants/order-status";
import { validateDataIntegrity } from "@/lib/data-integrity";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { SCHEMA_VERSION } from "@/lib/storage/storage-migration";
import { nowIso } from "@/lib/utils/date";
import {
  adminIdSchema,
  adminSettingsInputSchema,
  type AdminSettingsInput,
} from "@/schemas/admin";
import { clairWashDataSchema } from "@/schemas/entities";
import type {
  ClairWashData,
  Order,
  Partner,
  Payment,
  PlatformSettings,
  User,
} from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";
import {
  collectData,
  getOrderDetailForAdmin,
  type CustomerOrderDetail,
} from "./order.service";
import {
  buildMarkedPaidPayment,
  deriveOrderPaymentStatus,
} from "./payment.service";
import { summarizePartnerEarnings } from "./pricing.service";

export interface AdminDashboardStats {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  awaitingApprovalOrders: number;
  totalTransactionValue: number;
  commissionTotal: number;
  partnerNetTotal: number;
  deliveryTotal: number;
}

export interface AdminPartnerRow {
  partner: Partner;
  ownerName: string;
  ownerEmail: string;
}

export interface AdminCustomerRow {
  user: User;
  orderCount: number;
}

export interface AdminPaymentRow {
  payment: Payment;
  orderCode: string;
  customerName: string;
  partnerName: string;
}

export interface AdminPaymentOverview {
  rows: AdminPaymentRow[];
  paidCount: number;
  unpaidCount: number;
  refundedCount: number;
  failedCount: number;
  commissionTotal: number;
}

export interface AdminService {
  getDashboardStats(actorUserId: string): Result<AdminDashboardStats>;
  listOrders(actorUserId: string): Result<Order[]>;
  getOrderDetail(
    orderId: string,
    actorUserId: string,
  ): Result<CustomerOrderDetail | null>;
  listPartners(actorUserId: string): Result<AdminPartnerRow[]>;
  setPartnerActive(
    actorUserId: string,
    partnerId: string,
    isActive: boolean,
  ): Result<Partner>;
  listCustomers(actorUserId: string): Result<AdminCustomerRow[]>;
  setUserActive(
    actorUserId: string,
    userId: string,
    isActive: boolean,
  ): Result<User>;
  getPaymentOverview(actorUserId: string): Result<AdminPaymentOverview>;
  markPaymentPaid(actorUserId: string, paymentId: string): Result<Payment>;
  getSettings(actorUserId: string): Result<PlatformSettings>;
  updateSettings(
    actorUserId: string,
    input: AdminSettingsInput,
  ): Result<PlatformSettings>;
  exportData(actorUserId: string): Result<ClairWashData>;
  importData(actorUserId: string, json: string): Result<ClairWashData>;
  resetDemoData(actorUserId: string): Promise<Result<boolean>>;
  restoreSeedIfNeeded(actorUserId: string): Promise<Result<boolean>>;
}

type RepositoryWrite = () => Result<unknown, AppError>;

function validationError(error: ZodError): AppError {
  return createError(
    "VALIDATION_FAILED",
    error.issues[0]?.message ?? "Data admin tidak valid.",
  );
}

function resolveAdmin(store: ClairWashData, actorUserId: string): Result<User, AppError> {
  const actor = store.users.find((item) => item.id === actorUserId.trim());

  if (!actor || !requireAdmin(actor)) {
    return err(
      createError("FORBIDDEN", "Hanya admin aktif yang dapat melakukan aksi ini."),
    );
  }

  return ok(actor);
}

function commit(
  nextData: ClairWashData,
  writes: readonly RepositoryWrite[],
): Result<boolean, AppError> {
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data tidak konsisten.",
      ),
    );
  }

  for (const write of writes) {
    const result = write();

    if (!result.ok) {
      return err(result.error);
    }
  }

  return ok(true);
}

function replaceAllData(
  container: ServiceContainer,
  data: ClairWashData,
): Result<boolean, AppError> {
  const { repositories } = container;

  return commit(data, [
    () => repositories.users.replaceAll(data.users),
    () => repositories.credentials.replaceAll(data.credentials),
    () => repositories.partners.replaceAll(data.partners),
    () => repositories.services.replaceAll(data.services),
    () => repositories.addresses.replaceAll(data.addresses),
    () => repositories.orders.replaceAll(data.orders),
    () => repositories.orderHistory.replaceAll(data.orderHistory),
    () => repositories.orderAdjustments.replaceAll(data.orderAdjustments),
    () => repositories.payments.replaceAll(data.payments),
    () => repositories.notifications.replaceAll(data.notifications),
    () => repositories.settings.replaceAll([data.settings]),
    () => repositories.meta.replaceAll([data.meta]),
  ]);
}

function requireAdminActor(
  actorUserId: string,
  container: ServiceContainer,
): Result<User, AppError> {
  const parsedId = adminIdSchema.safeParse(actorUserId);

  if (!parsedId.success) {
    return err(validationError(parsedId.error));
  }

  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  return resolveAdmin(dataResult.value, parsedId.data);
}

export function createAdminService(
  container: ServiceContainer = createDefaultContainer(),
): AdminService {
  return {
    getDashboardStats(actorUserId: string): Result<AdminDashboardStats> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedId.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const earnings = summarizePartnerEarnings(store.orders);

      return ok({
        totalOrders: store.orders.length,
        activeOrders: store.orders.filter((order) => !isTerminalStatus(order.status))
          .length,
        completedOrders: earnings.completedCount,
        awaitingApprovalOrders: store.orders.filter(
          (order) => order.status === "awaiting_customer_approval",
        ).length,
        totalTransactionValue: earnings.grossTotal,
        commissionTotal: earnings.commissionTotal,
        partnerNetTotal: earnings.netTotal,
        deliveryTotal: earnings.deliveryTotal,
      });
    },

    listOrders(actorUserId: string): Result<Order[]> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const scope = resolveAdmin(dataResult.value, parsedId.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      return ok(
        [...dataResult.value.orders].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      );
    },

    getOrderDetail(
      orderId: string,
      actorUserId: string,
    ): Result<CustomerOrderDetail | null> {
      return getOrderDetailForAdmin(orderId, actorUserId, container);
    },

    listPartners(actorUserId: string): Result<AdminPartnerRow[]> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const scope = resolveAdmin(dataResult.value, parsedId.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const rows: AdminPartnerRow[] = dataResult.value.partners.map((partner) => {
        const owner = dataResult.value.users.find(
          (user) => user.id === partner.ownerId,
        );

        return {
          partner,
          ownerName: owner?.fullName ?? "-",
          ownerEmail: owner?.email ?? "-",
        };
      });

      return ok(
        rows.sort((a, b) =>
          a.partner.businessName.localeCompare(b.partner.businessName, "id"),
        ),
      );
    },

    setPartnerActive(
      actorUserId: string,
      partnerId: string,
      isActive: boolean,
    ): Result<Partner> {
      const parsedActor = adminIdSchema.safeParse(actorUserId);
      const parsedId = adminIdSchema.safeParse(partnerId);

      if (!parsedActor.success || !parsedId.success) {
        return err(
          createError("VALIDATION_FAILED", "Data mitra atau admin tidak valid."),
        );
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedActor.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const partner = store.partners.find((item) => item.id === parsedId.data);

      if (!partner) {
        return err(createError("NOT_FOUND", "Mitra tidak ditemukan."));
      }

      if (partner.isActive === isActive) {
        return ok(partner);
      }

      const timestamp = nowIso();
      const updated: Partner = { ...partner, isActive, updatedAt: timestamp };
      const nextData: ClairWashData = {
        ...store,
        partners: store.partners.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      };
      const saved = commit(nextData, [
        () => container.repositories.partners.update(updated),
      ]);

      return saved.ok ? ok(updated) : err(saved.error);
    },

    listCustomers(actorUserId: string): Result<AdminCustomerRow[]> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const scope = resolveAdmin(dataResult.value, parsedId.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const rows: AdminCustomerRow[] = dataResult.value.users
        .filter((user) => user.role === "customer")
        .map((user) => ({
          user,
          orderCount: dataResult.value.orders.filter(
            (order) => order.customerId === user.id,
          ).length,
        }));

      return ok(rows.sort((a, b) => a.user.fullName.localeCompare(b.user.fullName, "id")));
    },

    setUserActive(
      actorUserId: string,
      userId: string,
      isActive: boolean,
    ): Result<User> {
      const parsedActor = adminIdSchema.safeParse(actorUserId);
      const parsedId = adminIdSchema.safeParse(userId);

      if (!parsedActor.success || !parsedId.success) {
        return err(
          createError("VALIDATION_FAILED", "Data pelanggan atau admin tidak valid."),
        );
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedActor.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const user = store.users.find((item) => item.id === parsedId.data);

      if (!user || user.role !== "customer") {
        return err(
          createError("NOT_FOUND", "Pelanggan tidak ditemukan."),
        );
      }

      if (user.status === (isActive ? "active" : "inactive")) {
        return ok(user);
      }

      const timestamp = nowIso();
      const updated: User = {
        ...user,
        status: isActive ? "active" : "inactive",
        updatedAt: timestamp,
      };
      const nextData: ClairWashData = {
        ...store,
        users: store.users.map((item) => (item.id === updated.id ? updated : item)),
      };
      const saved = commit(nextData, [
        () => container.repositories.users.update(updated),
      ]);

      return saved.ok ? ok(updated) : err(saved.error);
    },

    getPaymentOverview(actorUserId: string): Result<AdminPaymentOverview> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedId.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const rows: AdminPaymentRow[] = store.payments
        .map((payment) => {
          const order = store.orders.find((item) => item.id === payment.orderId);

          return {
            payment,
            orderCode: order?.orderCode ?? "-",
            customerName: order?.customerNameSnapshot ?? "-",
            partnerName: order?.partnerNameSnapshot ?? "-",
          };
        })
        .sort((a, b) => b.payment.createdAt.localeCompare(a.payment.createdAt));

      return ok({
        rows,
        paidCount: store.payments.filter((item) => item.status === "paid").length,
        unpaidCount: store.payments.filter((item) => item.status === "unpaid")
          .length,
        refundedCount: store.payments.filter(
          (item) => item.status === "refunded",
        ).length,
        failedCount: store.payments.filter((item) => item.status === "failed")
          .length,
        commissionTotal: summarizePartnerEarnings(store.orders).commissionTotal,
      });
    },

    markPaymentPaid(actorUserId: string, paymentId: string): Result<Payment> {
      const parsedActor = adminIdSchema.safeParse(actorUserId);
      const parsedId = adminIdSchema.safeParse(paymentId);

      if (!parsedActor.success || !parsedId.success) {
        return err(
          createError("VALIDATION_FAILED", "Data pembayaran atau admin tidak valid."),
        );
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedActor.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const payment = store.payments.find((item) => item.id === parsedId.data);

      if (!payment) {
        return err(createError("NOT_FOUND", "Pembayaran tidak ditemukan."));
      }

      if (payment.kind === "partial_refund" || payment.status !== "unpaid") {
        return err(
          createError("CONFLICT", "Pembayaran ini tidak dapat ditandai lunas."),
        );
      }

      const timestamp = nowIso();
      const updatedPayment = buildMarkedPaidPayment(
        payment,
        timestamp,
        scope.value.id,
        `ADM-${payment.id.slice(-4)}`,
      );
      const order = store.orders.find((item) => item.id === payment.orderId);
      const updatedOrder = order
        ? {
            ...order,
            paymentStatus: deriveOrderPaymentStatus(
              store.payments
                .filter((item) => item.orderId === payment.orderId)
                .map((item) =>
                  item.id === updatedPayment.id ? updatedPayment : item,
                ),
            ),
            updatedAt: timestamp,
          }
        : null;
      const nextData: ClairWashData = {
        ...store,
        payments: store.payments.map((item) =>
          item.id === updatedPayment.id ? updatedPayment : item,
        ),
        orders: updatedOrder
          ? store.orders.map((item) =>
              item.id === updatedOrder.id ? updatedOrder : item,
            )
          : store.orders,
      };
      const writes: RepositoryWrite[] = [
        () => container.repositories.payments.update(updatedPayment),
      ];

      if (updatedOrder) {
        writes.push(() => container.repositories.orders.update(updatedOrder));
      }

      const saved = commit(nextData, writes);

      return saved.ok ? ok(updatedPayment) : err(saved.error);
    },

    getSettings(actorUserId: string): Result<PlatformSettings> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const scope = resolveAdmin(dataResult.value, parsedId.data);

      return scope.ok ? ok(dataResult.value.settings) : err(scope.error);
    },

    updateSettings(
      actorUserId: string,
      input: AdminSettingsInput,
    ): Result<PlatformSettings> {
      const parsedActor = adminIdSchema.safeParse(actorUserId);
      const parsedInput = adminSettingsInputSchema.safeParse(input);

      if (!parsedActor.success) {
        return err(validationError(parsedActor.error));
      }

      if (!parsedInput.success) {
        return err(validationError(parsedInput.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const store = dataResult.value;
      const scope = resolveAdmin(store, parsedActor.data);

      if (!scope.ok) {
        return err(scope.error);
      }

      const updated: PlatformSettings = {
        ...store.settings,
        ...parsedInput.data,
      };
      const nextData: ClairWashData = { ...store, settings: updated };
      const saved = commit(nextData, [
        () => container.repositories.settings.update(updated),
      ]);

      return saved.ok ? ok(updated) : err(saved.error);
    },

    exportData(actorUserId: string): Result<ClairWashData> {
      const parsedId = adminIdSchema.safeParse(actorUserId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const dataResult = collectData(container);

      if (!dataResult.ok) {
        return err(dataResult.error);
      }

      const scope = resolveAdmin(dataResult.value, parsedId.data);

      return scope.ok ? ok(dataResult.value) : err(scope.error);
    },

    importData(actorUserId: string, json: string): Result<ClairWashData> {
      const permission = requireAdminActor(actorUserId, container);

      if (!permission.ok) {
        return err(permission.error);
      }

      let parsedJson: unknown;

      try {
        parsedJson = JSON.parse(json);
      } catch {
        return err(createError("VALIDATION_FAILED", "File JSON tidak valid."));
      }

      const parsed = clairWashDataSchema.safeParse(parsedJson);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      if (parsed.data.meta.schemaVersion !== SCHEMA_VERSION) {
        return err(
          createError(
            "DATA_INTEGRITY",
            `Versi skema ${parsed.data.meta.schemaVersion} tidak didukung.`,
          ),
        );
      }

      const saved = replaceAllData(container, parsed.data);

      return saved.ok ? ok(parsed.data) : err(saved.error);
    },

    async resetDemoData(actorUserId: string): Promise<Result<boolean>> {
      const permission = requireAdminActor(actorUserId, container);

      if (!permission.ok) {
        return err(permission.error);
      }

      return resetSeedData(container);
    },

    async restoreSeedIfNeeded(actorUserId: string): Promise<Result<boolean>> {
      const permission = requireAdminActor(actorUserId, container);

      if (!permission.ok) {
        return err(permission.error);
      }

      return seedIfNeeded(container);
    },
  };
}
