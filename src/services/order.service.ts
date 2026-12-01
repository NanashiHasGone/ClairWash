import type { ZodError } from "zod";
import { validateDataIntegrity } from "@/lib/data-integrity";
import {
  canAccessOrder,
  canManagePartner,
  requireAdmin,
  requireCustomer,
  requirePartner,
} from "@/lib/auth/permissions";
import {
  evaluateAdjustment,
  resolveAdjustmentPolicy,
  type WeightAdjustmentPolicy,
} from "@/lib/constants/adjustment-policy";
import {
  actionRequiresNote,
  canTransition,
  getAllowedTransitions,
  isTerminalStatus,
  ORDER_ACTIONS,
  STATUS_LABELS,
  type OrderActionKind,
  type OrderActionType,
  type OrderActor,
} from "@/lib/constants/order-status";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import {
  jakartaClock,
  jakartaParts,
  nowIso,
} from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { parseWeightInput } from "@/lib/utils/number-input";
import {
  approveAdjustmentInputSchema,
  createOrderInputSchema,
  customerSnapshotSyncSchema,
  recordActualWeightInputSchema,
  rejectAdjustmentInputSchema,
  transitionOrderInputSchema,
  type AdjustmentDecisionSchemaInput,
  type CreateOrderInput as CreateOrderSchemaInput,
  type CustomerSnapshotSyncInput,
  type RecordActualWeightSchemaInput,
  type TransitionOrderSchemaInput,
} from "@/schemas/order";
import type {
  ClairWashData,
  Notification,
  Order,
  OrderAdjustment,
  OrderStatus,
  OrderStatusHistory,
  Partner,
  Payment,
  PickupAddress,
  Role,
  User,
} from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";
import {
  buildCashPayment,
  buildRefundedPayment,
  createAdjustmentPayment,
  createInitialPayment,
  deriveOrderPaymentStatus,
} from "./payment.service";
import {
  calculateAdjustedPrice,
  calculatePrice,
  selectCompletedOrders,
} from "./pricing.service";

export type CreateOrderInput = CreateOrderSchemaInput & { now?: Date };

export interface CreateOrderResult {
  order: Order;
  payment: Payment;
  history: OrderStatusHistory;
  notification: Notification;
}

export interface CustomerOrderDetail {
  order: Order;
  payment: Payment | null;
  payments: Payment[];
  adjustment: OrderAdjustment | null;
  adjustments: OrderAdjustment[];
  history: OrderStatusHistory[];
  partner: Partner | null;
}

export interface WeightAdjustmentPreview {
  actualWeightKg: number;
  billableWeightKg: number;
  totalPrice: number;
  differenceAmount: number;
  result: OrderAdjustment["result"];
  requiresApproval: boolean;
  decision: Extract<OrderAdjustment["decision"], "diterapkan_otomatis" | "menunggu">;
  isWithinLimit: boolean;
}

export interface OrderAction {
  type: OrderActionType;
  kind: OrderActionKind;
  to: OrderStatus;
  label: string;
  requiresNote: boolean;
}

export interface OrderService {
  syncCustomerSnapshots(
    input: CustomerSnapshotSyncInput,
  ): Result<number>;
  createOrder(input: CreateOrderInput): Result<CreateOrderResult>;
  getOrderForCustomer(
    orderId: string,
    customerId: string,
  ): Result<Order | null>;
  listOrdersForCustomer(customerId: string): Result<Order[]>;
  getOrderDetailForCustomer(
    orderId: string,
    customerId: string,
  ): Result<CustomerOrderDetail | null>;
  listOrdersForPartner(actorUserId: string): Result<Order[]>;
  listCompletedOrdersForPartner(actorUserId: string): Result<Order[]>;
  getOrderDetailForPartner(
    orderId: string,
    actorUserId: string,
  ): Result<CustomerOrderDetail | null>;
  getOrderDetailForAdmin(
    orderId: string,
    actorUserId: string,
  ): Result<CustomerOrderDetail | null>;
  transitionOrder(input: TransitionOrderInput): Result<TransitionOrderResult>;
  recordActualWeight(
    input: RecordActualWeightInput,
  ): Result<WeightAdjustmentResult>;
  approveAdjustment(
    input: AdjustmentDecisionInput,
  ): Result<AdjustmentApprovalResult>;
  rejectAdjustment(
    input: AdjustmentDecisionInput,
  ): Result<AdjustmentRejectionResult>;
}

export interface ApplyOrderTransitionInput {
  order: Order;
  to: OrderStatus;
  actor: OrderActor;
  changedBy?: string;
  note?: string;
  now?: Date;
}

export type TransitionOrderInput = TransitionOrderSchemaInput & { now?: Date };

export interface TransitionOrderResult {
  order: Order;
  payment: Payment;
  history: OrderStatusHistory;
  notifications: Notification[];
}

export type RecordActualWeightInput = RecordActualWeightSchemaInput & {
  now?: Date;
  policy?: Partial<WeightAdjustmentPolicy>;
};

export type AdjustmentDecisionInput = AdjustmentDecisionSchemaInput & {
  now?: Date;
};

export interface WeightAdjustmentResult {
  order: Order;
  adjustment: OrderAdjustment;
  history: OrderStatusHistory;
  payments: Payment[];
  notifications: Notification[];
}

export type AdjustmentApprovalResult = WeightAdjustmentResult;

export interface AdjustmentRejectionResult {
  order: Order;
  adjustment: OrderAdjustment;
  payment: Payment;
  history: OrderStatusHistory;
  notifications: Notification[];
}

function validationError(error: ZodError): AppError {
  return createError(
    "VALIDATION_FAILED",
    error.issues[0]?.message ?? "Data pesanan tidak valid.",
  );
}

export function collectData(container: ServiceContainer): Result<ClairWashData, AppError> {
  const users = container.repositories.users.getAll();
  if (!users.ok) {
    return err(users.error);
  }

  const credentials = container.repositories.credentials.getAll();
  if (!credentials.ok) {
    return err(credentials.error);
  }

  const partners = container.repositories.partners.getAll();
  if (!partners.ok) {
    return err(partners.error);
  }

  const services = container.repositories.services.getAll();
  if (!services.ok) {
    return err(services.error);
  }

  const addresses = container.repositories.addresses.getAll();
  if (!addresses.ok) {
    return err(addresses.error);
  }

  const orders = container.repositories.orders.getAll();
  if (!orders.ok) {
    return err(orders.error);
  }

  const orderHistory = container.repositories.orderHistory.getAll();
  if (!orderHistory.ok) {
    return err(orderHistory.error);
  }

  const adjustmentsResult = container.repositories.orderAdjustments.getAll();
  if (!adjustmentsResult.ok) {
    return err(adjustmentsResult.error);
  }

  const payments = container.repositories.payments.getAll();
  if (!payments.ok) {
    return err(payments.error);
  }

  const notifications = container.repositories.notifications.getAll();
  if (!notifications.ok) {
    return err(notifications.error);
  }

  const settingsList = container.repositories.settings.getAll();
  if (!settingsList.ok) {
    return err(settingsList.error);
  }
  const settings = settingsList.value[0];
  if (!settings) {
    return err(createError("NOT_FOUND", "Pengaturan platform tidak ditemukan."));
  }

  const metaList = container.repositories.meta.getAll();
  if (!metaList.ok) {
    return err(metaList.error);
  }
  const meta = metaList.value[0];
  if (!meta) {
    return err(createError("NOT_FOUND", "Data meta tidak ditemukan."));
  }

  return ok({
    users: users.value,
    credentials: credentials.value,
    partners: partners.value,
    services: services.value,
    addresses: addresses.value,
    orders: orders.value,
    orderHistory: orderHistory.value,
    orderAdjustments: adjustmentsResult.value,
    payments: payments.value,
    notifications: notifications.value,
    settings,
    meta,
  });
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function buildOrderCode(counter: number, timestamp: string): string {
  const parts = jakartaParts(new Date(timestamp));
  const date = `${parts.year}${pad(parts.month)}${pad(parts.day)}`;
  return `CW-${date}-${String(counter).padStart(4, "0")}`;
}

function parseClock(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (hour > 23 || minute > 59) {
    return null;
  }

  return hour * 60 + minute;
}

function trimmed(value: string | undefined): string | undefined {
  const result = value?.trim();
  return result ? result : undefined;
}

export function createOrder(
  input: CreateOrderInput,
  container: ServiceContainer = createDefaultContainer(),
): Result<CreateOrderResult> {
  const { now, ...rawInput } = input;
  const parsed = createOrderInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  if (now && Number.isNaN(now.getTime())) {
    return err(createError("VALIDATION_FAILED", "Waktu pembuatan tidak valid."));
  }

  const data = parsed.data;
  const timestamp = nowIso(now);
  const timestampDate = new Date(timestamp);
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const customer = store.users.find((item) => item.id === data.customerId);

  if (!customer || customer.role !== "customer" || customer.status !== "active") {
    return err(
      createError(
        "FORBIDDEN",
        "Hanya pelanggan aktif yang dapat membuat pesanan.",
      ),
    );
  }

  const partner = store.partners.find((item) => item.id === data.partnerId);

  if (!partner) {
    return err(createError("NOT_FOUND", "Mitra tidak ditemukan."));
  }

  if (!partner.isActive) {
    return err(
      createError("VALIDATION_FAILED", "Mitra ini tidak aktif dan tidak dapat dipesan."),
    );
  }

  if (!partner.isOpen) {
    return err(
      createError("VALIDATION_FAILED", "Mitra sedang tutup dan tidak menerima pesanan."),
    );
  }

  const service = store.services.find((item) => item.id === data.serviceId);

  if (!service || service.partnerId !== partner.id) {
    return err(
      createError("VALIDATION_FAILED", "Layanan tidak cocok atau bukan milik mitra ini."),
    );
  }

  if (!service.isActive) {
    return err(
      createError("VALIDATION_FAILED", "Layanan ini tidak aktif dan tidak dapat dipesan."),
    );
  }

  const owner = store.users.find((item) => item.id === partner.ownerId);

  if (!owner || owner.role !== "partner") {
    return err(
      createError("DATA_INTEGRITY", "Mitra tidak memiliki pemilik yang sah."),
    );
  }

  const pickupAvailable =
    data.fulfillmentMethod === "pickup_delivery"
      ? partner.pickupDeliveryAvailable
      : partner.dropoffPickupAvailable;

  if (!pickupAvailable) {
    return err(
      createError(
        "VALIDATION_FAILED",
        data.fulfillmentMethod === "pickup_delivery"
          ? "Mitra ini tidak menyediakan layanan antar-jemput."
          : "Mitra ini tidak menyediakan drop-off dan ambil.",
      ),
    );
  }

  if (data.estimatedWeightKg < partner.minimumWeight) {
    return err(
      createError(
        "VALIDATION_FAILED",
        `Berat estimasi minimal ${partner.minimumWeight} kg untuk mitra ini.`,
      ),
    );
  }

  let pickupAddress: PickupAddress | undefined;
  let scheduledAt: string | undefined;

  if (data.fulfillmentMethod === "pickup_delivery") {
    if (data.addressId && data.pickupAddress) {
      return err(
        createError(
          "VALIDATION_FAILED",
          "Pilih salah satu antara alamat tersimpan atau alamat baru.",
        ),
      );
    }

    if (data.addressId) {
      const address = store.addresses.find(
        (item) => item.id === data.addressId,
      );

      if (!address) {
        return err(createError("NOT_FOUND", "Alamat tidak ditemukan."));
      }

      if (address.customerId !== customer.id) {
        return err(
          createError("FORBIDDEN", "Alamat tersebut bukan milik pelanggan ini."),
        );
      }

      pickupAddress = {
        recipientName: address.recipientName,
        phone: address.phone,
        fullAddress: address.fullAddress,
        ...(trimmed(address.notes) ? { notes: trimmed(address.notes) } : {}),
      };
    } else if (data.pickupAddress) {
      pickupAddress = {
        recipientName: data.pickupAddress.recipientName,
        phone: data.pickupAddress.phone,
        fullAddress: data.pickupAddress.fullAddress,
        ...(trimmed(data.pickupAddress.notes)
          ? { notes: trimmed(data.pickupAddress.notes) }
          : {}),
      };
    } else {
      return err(
        createError("VALIDATION_FAILED", "Alamat penjemputan wajib diisi."),
      );
    }

    const parsedSchedule = data.scheduledAt ? new Date(data.scheduledAt) : null;

    if (!parsedSchedule || Number.isNaN(parsedSchedule.getTime())) {
      return err(
        createError("VALIDATION_FAILED", "Jadwal penjemputan tidak valid."),
      );
    }

    if (parsedSchedule.getTime() < timestampDate.getTime()) {
      return err(
        createError("VALIDATION_FAILED", "Jadwal penjemputan tidak boleh masa lalu."),
      );
    }

    const openMinutes = parseClock(partner.operatingHours.open);
    const closeMinutes = parseClock(partner.operatingHours.close);

    if (openMinutes === null || closeMinutes === null) {
      return err(
        createError("DATA_INTEGRITY", "Jam operasional mitra tidak valid."),
      );
    }

    const clock = jakartaClock(parsedSchedule);
    const scheduleMinutes = clock.hour * 60 + clock.minute;

    if (scheduleMinutes < openMinutes || scheduleMinutes >= closeMinutes) {
      return err(
        createError(
          "VALIDATION_FAILED",
          "Jadwal penjemputan berada di luar jam operasional mitra.",
        ),
      );
    }

    scheduledAt = parsedSchedule.toISOString();
  }

  const price = calculatePrice({
    pricePerKg: service.pricePerKg,
    minimumChargeKg: service.minimumChargeKg,
    estimatedWeightKg: data.estimatedWeightKg,
    fulfillmentMethod: data.fulfillmentMethod,
    deliveryFee: partner.deliveryFee,
    commissionRate: store.settings.commissionRate,
  });

  let counter = Math.max(
    store.meta.orderCounter + 1,
    store.orders.length + 1,
  );
  let orderCode = buildOrderCode(counter, timestamp);

  while (store.orders.some((item) => item.orderCode === orderCode)) {
    counter += 1;
    orderCode = buildOrderCode(counter, timestamp);
  }

  const orderId = createId("ord_");
  const payment = createInitialPayment(
    {
      id: orderId,
      orderCode,
      totalPrice: price.totalPrice,
      paymentMethod: data.paymentMethod,
    },
    timestampDate,
  );
  const orderNotes = trimmed(data.notes);
  const order: Order = {
    id: orderId,
    orderCode,
    customerId: customer.id,
    partnerId: partner.id,
    serviceId: service.id,
    customerNameSnapshot: customer.fullName,
    customerPhoneSnapshot: customer.phone,
    partnerNameSnapshot: partner.businessName,
    serviceNameSnapshot: service.name,
    serviceTypeSnapshot: service.type,
    pricePerKgSnapshot: service.pricePerKg,
    minimumChargeKgSnapshot: service.minimumChargeKg,
    commissionRateSnapshot: store.settings.commissionRate,
    estimatedWeightKg: data.estimatedWeightKg,
    billableWeightKg: price.billableWeightKg,
    fulfillmentMethod: data.fulfillmentMethod,
    ...(pickupAddress ? { pickupAddress } : {}),
    ...(scheduledAt ? { scheduledAt } : {}),
    laundrySubtotal: price.laundrySubtotal,
    deliveryFee: price.deliveryFee,
    totalPrice: price.totalPrice,
    commissionAmount: price.commissionAmount,
    partnerNetAmount: price.partnerNetAmount,
    paymentMethod: data.paymentMethod,
    paymentStatus: payment.status,
    status: "pending_partner_confirmation",
    ...(orderNotes ? { notes: orderNotes } : {}),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const history: OrderStatusHistory = {
    id: createId("hst_"),
    orderId: order.id,
    previousStatus: null,
    newStatus: "pending_partner_confirmation",
    changedBy: "system",
    createdAt: timestamp,
  };

  const notification: Notification = {
    id: createId("ntf_"),
    userId: owner.id,
    orderId: order.id,
    message: `Pesanan ${orderCode} berhasil dibuat dan menunggu konfirmasi ${partner.businessName}.`,
    createdAt: timestamp,
  };

  const nextData: ClairWashData = {
    ...store,
    orders: [...store.orders, order],
    orderHistory: [...store.orderHistory, history],
    payments: [...store.payments, payment],
    notifications: [...store.notifications, notification],
    meta: { ...store.meta, orderCounter: counter },
  };
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data pesanan tidak konsisten.",
      ),
    );
  }

  const writes: Result<unknown, AppError>[] = [
    container.repositories.orders.create(order),
    container.repositories.orderHistory.create(history),
    container.repositories.payments.create(payment),
    container.repositories.notifications.create(notification),
    container.repositories.meta.update(nextData.meta),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok({ order, payment, history, notification });
}

export function getOrderForCustomer(
  orderId: string,
  customerId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<Order | null> {
  if (!orderId.trim() || !customerId.trim()) {
    return err(
      createError("VALIDATION_FAILED", "Id pesanan atau pelanggan tidak valid."),
    );
  }

  const result = container.repositories.orders.getById(orderId.trim());

  if (!result.ok) {
    return err(result.error);
  }

  const order = result.value;

  if (!order || order.customerId !== customerId.trim()) {
    return ok(null);
  }

  return ok(order);
}

export function getAllowedActions(
  order: Pick<Order, "status" | "serviceTypeSnapshot" | "fulfillmentMethod">,
  actor: Role,
): OrderAction[] {
  const allowed = getAllowedTransitions(order.status, {
    serviceType: order.serviceTypeSnapshot,
    fulfillmentMethod: order.fulfillmentMethod,
    actor,
  });

  return ORDER_ACTIONS.filter(
    (action) => action.actors.includes(actor) && allowed.includes(action.to),
  ).map((action) => ({
    type: action.type,
    kind: action.kind,
    to: action.to,
    label:
      action.type === "cancel" &&
      order.status === "awaiting_customer_approval" &&
      actor === "customer"
        ? "Tolak Penyesuaian"
        : action.label,
    requiresNote: actionRequiresNote(action, actor),
  }));
}

export function buildWeightAdjustmentPreview(
  order: Order,
  actualWeightInput: string | number,
  policyOverrides: Partial<WeightAdjustmentPolicy> = {},
): Result<WeightAdjustmentPreview> {
  const actualWeightKg =
    typeof actualWeightInput === "string"
      ? parseWeightInput(actualWeightInput)
      : actualWeightInput;

  if (
    actualWeightKg === null ||
    !Number.isFinite(actualWeightKg) ||
    actualWeightKg <= 0
  ) {
    return err(
      createError(
        "VALIDATION_FAILED",
        "Berat timbangan harus angka positif, misalnya 3,9.",
      ),
    );
  }

  const policy = resolveAdjustmentPolicy(policyOverrides);
  const evaluation = evaluateAdjustment(
    order.estimatedWeightKg,
    actualWeightKg,
    policy,
  );

  if (!evaluation.isWithinLimit) {
    return err(
      createError(
        "VALIDATION_FAILED",
        `Berat aktual tidak boleh melebihi ${policy.maxActualWeightKg} kg.`,
      ),
    );
  }

  const price = calculateOrderAdjustedPrice(order, actualWeightKg);

  return ok({
    actualWeightKg,
    billableWeightKg: price.billableWeightKg,
    totalPrice: price.totalPrice,
    differenceAmount: price.totalPrice - order.totalPrice,
    result: evaluation.result,
    requiresApproval: evaluation.requiresApproval,
    decision: evaluation.requiresApproval ? "menunggu" : "diterapkan_otomatis",
    isWithinLimit: evaluation.isWithinLimit,
  });
}

export function selectOrderActions(
  order: Pick<
    Order,
    "status" | "serviceTypeSnapshot" | "fulfillmentMethod" | "actualWeightKg"
  >,
  actor: Role,
  policyOverrides: Partial<WeightAdjustmentPolicy> = {},
): OrderAction[] {
  const actions = getAllowedActions(order, actor);
  const isAwaitingWeight =
    actor === "partner" &&
    order.status === "received_at_partner" &&
    order.actualWeightKg === undefined;

  if (!isAwaitingWeight) {
    return actions;
  }

  const policy = resolveAdjustmentPolicy(policyOverrides);

  return policy.weighingEnabled
    ? actions.filter((action) => action.kind === "service")
    : actions.filter((action) => action.kind === "transition");
}

function listAdjustmentsForOrder(
  store: ClairWashData,
  orderId: string,
): OrderAdjustment[] {
  return store.orderAdjustments
    .filter((item) => item.orderId === orderId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function buildOrderDetail(
  store: ClairWashData,
  order: Order,
): CustomerOrderDetail {
  const payments = store.payments
    .filter((item) => item.orderId === order.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const history = store.orderHistory
    .filter((item) => item.orderId === order.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const partner = store.partners.find((item) => item.id === order.partnerId) ?? null;
  const adjustments = listAdjustmentsForOrder(store, order.id);
  const pendingAdjustment = adjustments.find(
    (item) => item.decision === "menunggu",
  );

  return {
    order,
    payment: payments[0] ?? null,
    payments,
    adjustment:
      pendingAdjustment ?? adjustments[adjustments.length - 1] ?? null,
    adjustments,
    history,
    partner,
  };
}

export function listOrdersForCustomer(
  customerId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<Order[]> {
  if (!customerId.trim()) {
    return err(
      createError("VALIDATION_FAILED", "Id pelanggan tidak valid."),
    );
  }

  const users = container.repositories.users.getAll();

  if (!users.ok) {
    return err(users.error);
  }

  const user = users.value.find((item) => item.id === customerId.trim());

  if (!user || user.role !== "customer" || user.status !== "active") {
    return err(
      createError("FORBIDDEN", "Hanya pelanggan aktif yang dapat melihat pesanan."),
    );
  }

  const orders = container.repositories.orders.getAll();

  if (!orders.ok) {
    return err(orders.error);
  }

  return ok(
    orders.value
      .filter((order) => order.customerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export function getOrderDetailForCustomer(
  orderId: string,
  customerId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<CustomerOrderDetail | null> {
  if (!orderId.trim() || !customerId.trim()) {
    return err(
      createError("VALIDATION_FAILED", "Id pesanan atau pelanggan tidak valid."),
    );
  }

  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const user = store.users.find((item) => item.id === customerId.trim());

  if (!user || user.role !== "customer" || user.status !== "active") {
    return err(
      createError("FORBIDDEN", "Hanya pelanggan aktif yang dapat melihat pesanan."),
    );
  }

  const order = store.orders.find((item) => item.id === orderId.trim());

  if (!order || !canAccessOrder(user, order)) {
    return ok(null);
  }

  return ok(buildOrderDetail(store, order));
}

function resolvePartnerScope(
  store: ClairWashData,
  actorUserId: string,
): Result<{ actor: User; ownedPartner: Partner }> {
  const actor = store.users.find((item) => item.id === actorUserId.trim());

  if (!actor || !requirePartner(actor)) {
    return err(
      createError("FORBIDDEN", "Hanya mitra aktif yang dapat melihat pesanan."),
    );
  }

  const ownedPartner = store.partners.find(
    (item) => item.ownerId === actor.id,
  );

  if (!ownedPartner) {
    return err(createError("FORBIDDEN", "Profil mitra tidak ditemukan."));
  }

  return ok({ actor, ownedPartner });
}

export function listOrdersForPartner(
  actorUserId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<Order[]> {
  if (!actorUserId.trim()) {
    return err(createError("VALIDATION_FAILED", "Akun mitra tidak valid."));
  }

  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const scope = resolvePartnerScope(dataResult.value, actorUserId);

  if (!scope.ok) {
    return err(scope.error);
  }

  return ok(
    dataResult.value.orders
      .filter((order) => order.partnerId === scope.value.ownedPartner.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export function listCompletedOrdersForPartner(
  actorUserId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<Order[]> {
  const orders = listOrdersForPartner(actorUserId, container);

  if (!orders.ok) {
    return err(orders.error);
  }

  return ok(selectCompletedOrders(orders.value));
}

export function getOrderDetailForPartner(
  orderId: string,
  actorUserId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<CustomerOrderDetail | null> {
  if (!orderId.trim() || !actorUserId.trim()) {
    return err(
      createError("VALIDATION_FAILED", "Id pesanan atau mitra tidak valid."),
    );
  }

  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const scope = resolvePartnerScope(store, actorUserId);

  if (!scope.ok) {
    return err(scope.error);
  }

  const order = store.orders.find((item) => item.id === orderId.trim());
  const orderPartner = store.partners.find(
    (item) => item.id === order?.partnerId,
  );

  if (
    !order ||
    !orderPartner ||
    !canAccessOrder(scope.value.actor, order, orderPartner.ownerId)
  ) {
    return ok(null);
  }

  return ok(buildOrderDetail(store, order));
}

export function getOrderDetailForAdmin(
  orderId: string,
  actorUserId: string,
  container: ServiceContainer = createDefaultContainer(),
): Result<CustomerOrderDetail | null> {
  if (!orderId.trim() || !actorUserId.trim()) {
    return err(
      createError("VALIDATION_FAILED", "Id pesanan atau admin tidak valid."),
    );
  }

  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const actor = store.users.find((item) => item.id === actorUserId.trim());

  if (!actor || !requireAdmin(actor)) {
    return err(
      createError("FORBIDDEN", "Hanya admin aktif yang dapat melihat pesanan."),
    );
  }

  const order = store.orders.find((item) => item.id === orderId.trim());

  if (!order) {
    return ok(null);
  }

  return ok(buildOrderDetail(store, order));
}

function buildTransitionNotifications(
  order: Order,
  actorName: string,
  recipientIds: readonly string[],
  timestamp: string,
): Notification[] {
  const uniqueIds = recipientIds.filter(
    (id, index) => recipientIds.indexOf(id) === index,
  );

  return uniqueIds.map((userId) => ({
    id: createId("ntf_"),
    userId,
    orderId: order.id,
    message: `Pesanan ${order.orderCode} diperbarui menjadi ${STATUS_LABELS[order.status]} oleh ${actorName}.`,
    createdAt: timestamp,
  }));
}

export function transitionOrder(
  input: TransitionOrderInput,
  container: ServiceContainer = createDefaultContainer(),
): Result<TransitionOrderResult> {
  const { now, ...rawInput } = input;
  const parsed = transitionOrderInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  if (now && Number.isNaN(now.getTime())) {
    return err(createError("VALIDATION_FAILED", "Waktu transisi tidak valid."));
  }

  const data = parsed.data;
  const timestamp = nowIso(now);
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const actorUser = store.users.find((item) => item.id === data.userId);

  if (
    !actorUser ||
    actorUser.status !== "active" ||
    actorUser.role !== data.actor
  ) {
    return err(
      createError("FORBIDDEN", "Aktor tidak sah untuk mengubah pesanan ini."),
    );
  }

  const order = store.orders.find((item) => item.id === data.orderId);

  if (!order) {
    return err(createError("NOT_FOUND", "Pesanan tidak ditemukan."));
  }

  const partner = store.partners.find((item) => item.id === order.partnerId);

  if (!partner) {
    return err(
      createError("DATA_INTEGRITY", "Mitra pesanan tidak ditemukan."),
    );
  }

  if (!canAccessOrder(actorUser, order, partner.ownerId)) {
    return err(
      createError("FORBIDDEN", "Anda tidak memiliki akses ke pesanan ini."),
    );
  }

  const transitioned = applyOrderTransition({
    order,
    to: data.to,
    actor: data.actor,
    changedBy: actorUser.id,
    note: data.note,
    now,
  });

  if (!transitioned.ok) {
    return err(transitioned.error);
  }

  const orderPayments = store.payments.filter(
    (item) => item.orderId === order.id,
  );

  if (orderPayments.length === 0) {
    return err(
      createError("DATA_INTEGRITY", "Pembayaran pesanan tidak ditemukan."),
    );
  }

  const primaryPayment =
    orderPayments.find((item) => item.kind === "initial") ?? orderPayments[0];
  let updatedPayments = orderPayments;

  if (data.to === "rejected" || data.to === "cancelled") {
    updatedPayments = orderPayments.map((item) =>
      item.kind !== "partial_refund" && item.status === "paid"
        ? buildRefundedPayment(item, timestamp, actorUser.id)
        : item,
    );
  }

  if (data.to === "completed" && order.paymentMethod === "cash") {
    updatedPayments = updatedPayments.map((item) =>
      item.status === "unpaid"
        ? buildCashPayment(item, timestamp, actorUser.id)
        : item,
    );
  }

  const updatedPayment =
    updatedPayments.find((item) => item.id === primaryPayment.id) ??
    primaryPayment;
  const updatedOrder: Order = {
    ...transitioned.value.order,
    paymentStatus: deriveOrderPaymentStatus(updatedPayments),
  };

  const notifications = buildTransitionNotifications(
    updatedOrder,
    actorUser.fullName,
    [order.customerId, partner.ownerId],
    timestamp,
  );
  const nextData: ClairWashData = {
    ...store,
    orders: store.orders.map((item) =>
      item.id === updatedOrder.id ? updatedOrder : item,
    ),
    payments: store.payments.map(
      (item) => updatedPayments.find((payment) => payment.id === item.id) ?? item,
    ),
    orderHistory: [...store.orderHistory, transitioned.value.history],
    notifications: [...store.notifications, ...notifications],
  };
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data pesanan tidak konsisten.",
      ),
    );
  }

  const writes: Result<unknown, AppError>[] = [
    container.repositories.orders.update(updatedOrder),
    ...updatedPayments.map((payment) =>
      container.repositories.payments.update(payment),
    ),
    container.repositories.orderHistory.create(transitioned.value.history),
    ...notifications.map((notification) =>
      container.repositories.notifications.create(notification),
    ),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok({
    order: updatedOrder,
    payment: updatedPayment,
    history: transitioned.value.history,
    notifications,
  });
}

function findPendingAdjustment(
  store: ClairWashData,
  orderId: string,
): OrderAdjustment | undefined {
  return store.orderAdjustments.find(
    (item) => item.orderId === orderId && item.decision === "menunggu",
  );
}

function calculateOrderAdjustedPrice(
  order: Order,
  actualWeightKg: number,
) {
  return calculateAdjustedPrice({
    pricePerKg: order.pricePerKgSnapshot,
    minimumChargeKg: order.minimumChargeKgSnapshot,
    actualWeightKg,
    fulfillmentMethod: order.fulfillmentMethod,
    deliveryFee: order.deliveryFee,
    commissionRate: order.commissionRateSnapshot,
  });
}

function buildDifferencePayments(
  order: Order,
  adjustment: OrderAdjustment,
  timestamp: string,
  actorId: string,
): Payment[] {
  if (adjustment.differenceAmount === 0) {
    return [];
  }

  return [
    createAdjustmentPayment({
      kind: adjustment.differenceAmount > 0 ? "top_up" : "partial_refund",
      order,
      amount: Math.abs(adjustment.differenceAmount),
      now: new Date(timestamp),
      recordedBy: actorId,
    }),
  ];
}

function applyAdjustedFields(
  order: Order,
  actualWeightKg: number,
  price: ReturnType<typeof calculateOrderAdjustedPrice>,
  payments: Payment[],
  timestamp: string,
): Order {
  return {
    ...order,
    actualWeightKg,
    weightVerifiedAt: order.weightVerifiedAt ?? timestamp,
    billableWeightKg: price.billableWeightKg,
    laundrySubtotal: price.laundrySubtotal,
    deliveryFee: price.deliveryFee,
    totalPrice: price.totalPrice,
    commissionAmount: price.commissionAmount,
    partnerNetAmount: price.partnerNetAmount,
    paymentStatus: deriveOrderPaymentStatus(payments),
    updatedAt: timestamp,
  };
}

function buildAdjustmentNotifications(
  order: Order,
  recipientIds: readonly string[],
  message: string,
  timestamp: string,
): Notification[] {
  return [...new Set(recipientIds)].map((userId) => ({
    id: createId("ntf_"),
    userId,
    orderId: order.id,
    message,
    createdAt: timestamp,
  }));
}

export function recordActualWeight(
  input: RecordActualWeightInput,
  container: ServiceContainer = createDefaultContainer(),
): Result<WeightAdjustmentResult> {
  const { now, policy: policyOverrides, ...rawInput } = input;
  const parsed = recordActualWeightInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  if (now && Number.isNaN(now.getTime())) {
    return err(createError("VALIDATION_FAILED", "Waktu penimbangan tidak valid."));
  }

  const policy = resolveAdjustmentPolicy(policyOverrides);

  if (!policy.weighingEnabled) {
    return err(
      createError("VALIDATION_FAILED", "Penimbangan mitra sedang tidak aktif."),
    );
  }

  const timestamp = nowIso(now);
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const actor = store.users.find((item) => item.id === parsed.data.actorId.trim());
  const partner = store.partners.find(
    (item) => item.ownerId === parsed.data.actorId.trim(),
  );

  if (!actor || !partner || !canManagePartner(actor, partner)) {
    return err(
      createError("FORBIDDEN", "Hanya mitra pemilik pesanan yang dapat menimbang."),
    );
  }

  const order = store.orders.find((item) => item.id === parsed.data.orderId.trim());

  if (!order || order.partnerId !== partner?.id) {
    return err(
      createError("FORBIDDEN", "Anda tidak memiliki akses ke pesanan ini."),
    );
  }

  if (order.status !== "received_at_partner") {
    return err(
      createError(
        "CONFLICT",
        "Berat aktual hanya dapat dicatat saat pesanan diterima mitra.",
      ),
    );
  }

  if (order.actualWeightKg !== undefined || order.weightVerifiedAt !== undefined) {
    return err(
      createError("CONFLICT", "Berat aktual pesanan ini sudah dicatat."),
    );
  }

  const actualWeightKg = parsed.data.actualWeightKg;
  const evaluation = evaluateAdjustment(
    order.estimatedWeightKg,
    actualWeightKg,
    policy,
  );

  if (!evaluation.isWithinLimit) {
    return err(
      createError(
        "VALIDATION_FAILED",
        `Berat aktual tidak boleh melebihi ${policy.maxActualWeightKg} kg.`,
      ),
    );
  }

  const price = calculateOrderAdjustedPrice(order, actualWeightKg);
  const differenceAmount = price.totalPrice - order.totalPrice;
  const decision = evaluation.requiresApproval
    ? "menunggu"
    : "diterapkan_otomatis";
  const adjustment: OrderAdjustment = {
    id: createId("adj_"),
    orderId: order.id,
    estimatedWeightKg: order.estimatedWeightKg,
    actualWeightKg,
    previousTotalPrice: order.totalPrice,
    adjustedTotalPrice: price.totalPrice,
    differenceAmount,
    result: evaluation.result,
    decision,
    requiredApproval: evaluation.requiresApproval,
    recordedBy: actor.id,
    createdAt: timestamp,
    ...(evaluation.requiresApproval
      ? {}
      : { decidedBy: actor.id, decidedAt: timestamp }),
  };
  const orderPayments = store.payments.filter(
    (item) => item.orderId === order.id,
  );
  const target: OrderStatus = evaluation.requiresApproval
    ? "awaiting_customer_approval"
    : order.serviceTypeSnapshot === "iron_only"
      ? "ironing"
      : "washing";
  const transitioned = applyOrderTransition({
    order,
    to: target,
    actor: "partner",
    changedBy: actor.id,
    now,
  });

  if (!transitioned.ok) {
    return err(transitioned.error);
  }

  let updatedOrder: Order;
  let nextPayments = orderPayments;

  if (evaluation.requiresApproval) {
    updatedOrder = {
      ...transitioned.value.order,
      actualWeightKg,
      weightVerifiedAt: timestamp,
    };
  } else {
    nextPayments = [
      ...orderPayments,
      ...buildDifferencePayments(order, adjustment, timestamp, actor.id),
    ];
    updatedOrder = applyAdjustedFields(
      transitioned.value.order,
      actualWeightKg,
      price,
      nextPayments,
      timestamp,
    );
  }

  const message = evaluation.requiresApproval
    ? `Berat aktual ${order.orderCode} adalah ${actualWeightKg} kg dan menunggu persetujuan Anda.`
    : `Berat aktual ${order.orderCode} adalah ${actualWeightKg} kg. Pesanan dilanjutkan dengan harga terbaru.`;
  const notifications = buildAdjustmentNotifications(
    updatedOrder,
    [order.customerId, partner.ownerId],
    message,
    timestamp,
  );
  const nextData: ClairWashData = {
    ...store,
    orders: store.orders.map((item) =>
      item.id === updatedOrder.id ? updatedOrder : item,
    ),
    orderAdjustments: [...store.orderAdjustments, adjustment],
    payments: [
      ...store.payments.map(
        (item) =>
          nextPayments.find((payment) => payment.id === item.id) ?? item,
      ),
      ...nextPayments.filter(
        (payment) => !store.payments.some((item) => item.id === payment.id),
      ),
    ],
    orderHistory: [...store.orderHistory, transitioned.value.history],
    notifications: [...store.notifications, ...notifications],
  };
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data penyesuaian tidak konsisten.",
      ),
    );
  }

  const newPayments = nextPayments.filter(
    (payment) => !store.payments.some((item) => item.id === payment.id),
  );
  const writes: Result<unknown, AppError>[] = [
    container.repositories.orders.update(updatedOrder),
    container.repositories.orderAdjustments.create(adjustment),
    container.repositories.orderHistory.create(transitioned.value.history),
    ...newPayments.map((payment) =>
      container.repositories.payments.create(payment),
    ),
    ...notifications.map((notification) =>
      container.repositories.notifications.create(notification),
    ),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok({
    order: updatedOrder,
    adjustment,
    history: transitioned.value.history,
    payments: nextPayments,
    notifications,
  });
}

export function approveAdjustment(
  input: AdjustmentDecisionInput,
  container: ServiceContainer = createDefaultContainer(),
): Result<AdjustmentApprovalResult> {
  const { now, ...rawInput } = input;
  const parsed = approveAdjustmentInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  if (now && Number.isNaN(now.getTime())) {
    return err(createError("VALIDATION_FAILED", "Waktu persetujuan tidak valid."));
  }

  const timestamp = nowIso(now);
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const actor = store.users.find((item) => item.id === parsed.data.actorId.trim());

  if (!actor || !requireCustomer(actor)) {
    return err(
      createError("FORBIDDEN", "Hanya pelanggan aktif yang dapat menyetujui."),
    );
  }

  const order = store.orders.find((item) => item.id === parsed.data.orderId.trim());

  if (!order || order.customerId !== actor.id) {
    return err(
      createError("FORBIDDEN", "Anda tidak memiliki akses ke pesanan ini."),
    );
  }

  if (order.status !== "awaiting_customer_approval") {
    return err(
      createError(
        "CONFLICT",
        "Pesanan ini tidak menunggu persetujuan penyesuaian.",
      ),
    );
  }

  const adjustment = findPendingAdjustment(store, order.id);

  if (!adjustment) {
    return err(
      createError("NOT_FOUND", "Penyesuaian berat yang menunggu tidak ditemukan."),
    );
  }

  const price = calculateOrderAdjustedPrice(order, adjustment.actualWeightKg);

  if (price.totalPrice !== adjustment.adjustedTotalPrice) {
    return err(
      createError("DATA_INTEGRITY", "Rincian harga penyesuaian tidak cocok."),
    );
  }

  const target: OrderStatus =
    order.serviceTypeSnapshot === "iron_only" ? "ironing" : "washing";
  const transitioned = applyOrderTransition({
    order,
    to: target,
    actor: "customer",
    changedBy: actor.id,
    now,
  });

  if (!transitioned.ok) {
    return err(transitioned.error);
  }

  const orderPayments = store.payments.filter(
    (item) => item.orderId === order.id,
  );
  const newPayments = buildDifferencePayments(
    order,
    adjustment,
    timestamp,
    actor.id,
  );
  const nextPayments = [...orderPayments, ...newPayments];
  const updatedOrder = applyAdjustedFields(
    transitioned.value.order,
    adjustment.actualWeightKg,
    price,
    nextPayments,
    timestamp,
  );
  const updatedAdjustment: OrderAdjustment = {
    ...adjustment,
    decision: "disetujui",
    decidedBy: actor.id,
    decidedAt: timestamp,
  };
  const partner = store.partners.find((item) => item.id === order.partnerId);
  const notifications = buildAdjustmentNotifications(
    updatedOrder,
    [order.customerId, ...(partner ? [partner.ownerId] : [])],
    `Penyesuaian berat ${order.orderCode} disetujui. Pesanan dapat dilanjutkan.`,
    timestamp,
  );
  const nextData: ClairWashData = {
    ...store,
    orders: store.orders.map((item) =>
      item.id === updatedOrder.id ? updatedOrder : item,
    ),
    orderAdjustments: store.orderAdjustments.map((item) =>
      item.id === updatedAdjustment.id ? updatedAdjustment : item,
    ),
    payments: [...store.payments, ...newPayments],
    orderHistory: [...store.orderHistory, transitioned.value.history],
    notifications: [...store.notifications, ...notifications],
  };
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data persetujuan tidak konsisten.",
      ),
    );
  }

  const writes: Result<unknown, AppError>[] = [
    container.repositories.orders.update(updatedOrder),
    container.repositories.orderAdjustments.update(updatedAdjustment),
    container.repositories.orderHistory.create(transitioned.value.history),
    ...newPayments.map((payment) =>
      container.repositories.payments.create(payment),
    ),
    ...notifications.map((notification) =>
      container.repositories.notifications.create(notification),
    ),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok({
    order: updatedOrder,
    adjustment: updatedAdjustment,
    history: transitioned.value.history,
    payments: nextPayments,
    notifications,
  });
}

export function rejectAdjustment(
  input: AdjustmentDecisionInput,
  container: ServiceContainer = createDefaultContainer(),
): Result<AdjustmentRejectionResult> {
  const { now, ...rawInput } = input;
  const parsed = rejectAdjustmentInputSchema.safeParse(rawInput);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  if (now && Number.isNaN(now.getTime())) {
    return err(createError("VALIDATION_FAILED", "Waktu penolakan tidak valid."));
  }

  const timestamp = nowIso(now);
  const dataResult = collectData(container);

  if (!dataResult.ok) {
    return err(dataResult.error);
  }

  const store = dataResult.value;
  const actor = store.users.find((item) => item.id === parsed.data.actorId.trim());

  if (!actor || !requireCustomer(actor)) {
    return err(
      createError("FORBIDDEN", "Hanya pelanggan aktif yang dapat menolak."),
    );
  }

  const order = store.orders.find((item) => item.id === parsed.data.orderId.trim());

  if (!order || order.customerId !== actor.id) {
    return err(
      createError("FORBIDDEN", "Anda tidak memiliki akses ke pesanan ini."),
    );
  }

  if (order.status !== "awaiting_customer_approval") {
    return err(
      createError(
        "CONFLICT",
        "Pesanan ini tidak menunggu persetujuan penyesuaian.",
      ),
    );
  }

  const adjustment = findPendingAdjustment(store, order.id);

  if (!adjustment) {
    return err(
      createError("NOT_FOUND", "Penyesuaian berat yang menunggu tidak ditemukan."),
    );
  }

  const updatedAdjustment: OrderAdjustment = {
    ...adjustment,
    decision: "ditolak",
    decidedBy: actor.id,
    decidedAt: timestamp,
  };
  const savedDecision = container.repositories.orderAdjustments.update(
    updatedAdjustment,
  );

  if (!savedDecision.ok) {
    return err(savedDecision.error);
  }

  const transitioned = transitionOrder(
    {
      orderId: order.id,
      to: "cancelled",
      actor: "customer",
      userId: actor.id,
      note: "Berat aktual ditolak pelanggan.",
      now,
    },
    container,
  );

  if (!transitioned.ok) {
    container.repositories.orderAdjustments.update(adjustment);
    return err(transitioned.error);
  }

  const freshData = collectData(container);

  if (!freshData.ok) {
    return err(freshData.error);
  }

  const partner = freshData.value.partners.find(
    (item) => item.id === order.partnerId,
  );
  const notification: Notification = {
    id: createId("ntf_"),
    userId: partner?.ownerId ?? actor.id,
    orderId: order.id,
    message: `Penyesuaian berat ${order.orderCode} ditolak pelanggan. Pesanan dibatalkan.`,
    createdAt: timestamp,
  };
  const nextData: ClairWashData = {
    ...freshData.value,
    orderAdjustments: freshData.value.orderAdjustments.map((item) =>
      item.id === updatedAdjustment.id ? updatedAdjustment : item,
    ),
    notifications: [...freshData.value.notifications, notification],
  };
  const integrity = validateDataIntegrity(nextData);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        integrity.error[0]?.message ?? "Data penolakan tidak konsisten.",
      ),
    );
  }

  const savedNotification = container.repositories.notifications.create(notification);

  if (!savedNotification.ok) {
    return err(savedNotification.error);
  }

  return ok({
    order: transitioned.value.order,
    adjustment: updatedAdjustment,
    payment: transitioned.value.payment,
    history: transitioned.value.history,
    notifications: [...transitioned.value.notifications, notification],
  });
}

function syncCustomerSnapshots(
  input: CustomerSnapshotSyncInput,
  container: ServiceContainer,
): Result<number> {
  const parsed = customerSnapshotSyncSchema.safeParse(input);

  if (!parsed.success) {
    return err(validationError(parsed.error));
  }

  const ordersResult = container.repositories.orders.getAll();

  if (!ordersResult.ok) {
    return err(ordersResult.error);
  }

  const count = ordersResult.value.filter(
    (order) =>
      order.customerId === parsed.data.customerId &&
      (order.customerNameSnapshot !== parsed.data.fullName ||
        order.customerPhoneSnapshot !== parsed.data.phone),
  ).length;

  if (count === 0) {
    return ok(0);
  }

  const synced = ordersResult.value.map((order) =>
    order.customerId === parsed.data.customerId
      ? {
          ...order,
          customerNameSnapshot: parsed.data.fullName,
          customerPhoneSnapshot: parsed.data.phone,
        }
      : order,
  );

  const writeResult = container.repositories.orders.replaceAll(synced);

  if (!writeResult.ok) {
    return err(writeResult.error);
  }

  return ok(count);
}

export function createOrderService(
  container: ServiceContainer = createDefaultContainer(),
): OrderService {
  return {
    syncCustomerSnapshots: (input: CustomerSnapshotSyncInput) =>
      syncCustomerSnapshots(input, container),
    createOrder: (input: CreateOrderInput) => createOrder(input, container),
    getOrderForCustomer: (orderId: string, customerId: string) =>
      getOrderForCustomer(orderId, customerId, container),
    listOrdersForCustomer: (customerId: string) =>
      listOrdersForCustomer(customerId, container),
    getOrderDetailForCustomer: (orderId: string, customerId: string) =>
      getOrderDetailForCustomer(orderId, customerId, container),
    listOrdersForPartner: (actorUserId: string) =>
      listOrdersForPartner(actorUserId, container),
    listCompletedOrdersForPartner: (actorUserId: string) =>
      listCompletedOrdersForPartner(actorUserId, container),
    getOrderDetailForPartner: (orderId: string, actorUserId: string) =>
      getOrderDetailForPartner(orderId, actorUserId, container),
    getOrderDetailForAdmin: (orderId: string, actorUserId: string) =>
      getOrderDetailForAdmin(orderId, actorUserId, container),
    transitionOrder: (input: TransitionOrderInput) =>
      transitionOrder(input, container),
    recordActualWeight: (input: RecordActualWeightInput) =>
      recordActualWeight(input, container),
    approveAdjustment: (input: AdjustmentDecisionInput) =>
      approveAdjustment(input, container),
    rejectAdjustment: (input: AdjustmentDecisionInput) =>
      rejectAdjustment(input, container),
  };
}

export function applyOrderTransition(
  input: ApplyOrderTransitionInput,
): Result<{ order: Order; history: OrderStatusHistory }> {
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

  const needsNote =
    input.to === "rejected" ||
    (input.to === "cancelled" && input.actor === "admin");

  if (needsNote && !trimmed(input.note)) {
    return err(
      createError("VALIDATION_FAILED", "Alasan perubahan status wajib diisi."),
    );
  }

  const note = trimmed(input.note);

  const timestamp = nowIso(input.now);
  const changedBy = input.changedBy ?? input.actor;

  const history: OrderStatusHistory = {
    id: createId("hst_"),
    orderId: input.order.id,
    previousStatus: currentStatus,
    newStatus: input.to,
    changedBy,
    ...(note ? { note } : {}),
    createdAt: timestamp,
  };

  const updatedOrder: Order = {
    ...input.order,
    status: input.to,
    updatedAt: timestamp,
    ...(input.to === "completed" ? { completedAt: timestamp } : {}),
    ...(input.to === "rejected" ? { rejectionReason: note } : {}),
    ...(input.to === "cancelled"
      ? { ...(note ? { cancellationReason: note } : {}), cancelledBy: changedBy }
      : {}),
  };

  return ok({ order: updatedOrder, history });
}
