import { DEMO_PASSWORD, hashPassword } from "@/lib/auth/password";
import { STATUS_LABELS } from "@/lib/constants/order-status";
import { validateDataIntegrity } from "@/lib/data-integrity";
import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import {
  createAppMeta,
  isMetaCurrent,
  META_ID,
  SETTINGS_ID,
} from "@/lib/storage/storage-migration";
import {
  jakartaIso,
  jakartaParts,
  nowIso,
  type JakartaDateParts,
} from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import { normalizeEmail } from "@/lib/utils/validation";
import type { ServiceContainer } from "@/services/container";
import { calculatePrice } from "@/services/pricing.service";
import type {
  Address,
  ClairWashData,
  Credentials,
  FulfillmentMethod,
  LaundryService,
  Notification,
  Order,
  OrderStatus,
  OrderStatusHistory,
  Partner,
  Payment,
  PaymentMethod,
  PaymentStatus,
  PickupAddress,
  PlatformSettings,
  Role,
  User,
} from "@/types/entities";

const COMMISSION_RATE = 10;
const ORDER_CODE_PREFIX = "CW";

interface MakeUserInput {
  role: Role;
  fullName: string;
  email: string;
  phone: string;
  now: string;
}

function makeUser(input: MakeUserInput): User {
  return {
    id: createId("usr_"),
    fullName: input.fullName,
    email: normalizeEmail(input.email),
    phone: input.phone,
    role: input.role,
    status: "active",
    createdAt: input.now,
    updatedAt: input.now,
  };
}

function makeCredentials(user: User, passwordHash: string): Credentials {
  return {
    id: user.id,
    userId: user.id,
    passwordHash,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function makeAddress(
  customer: User,
  label: string,
  fullAddress: string,
): Address {
  return {
    id: createId("adr_"),
    customerId: customer.id,
    label,
    recipientName: customer.fullName,
    phone: customer.phone,
    fullAddress,
  };
}

function pickupSnapshot(address: Address): PickupAddress {
  return {
    recipientName: address.recipientName,
    phone: address.phone,
    fullAddress: address.fullAddress,
  };
}

function makeService(
  partner: Partner,
  name: string,
  type: LaundryService["type"],
  pricePerKg: number,
  minimumChargeKg: number,
  estimatedHours: number,
  description: string,
): LaundryService {
  return {
    id: createId("svc_"),
    partnerId: partner.id,
    name,
    type,
    description,
    pricePerKg,
    minimumChargeKg,
    estimatedHours,
    isActive: true,
  };
}

function historyTimestamp(
  createdAt: string,
  index: number,
  total: number,
  now: Date,
): string {
  const start = new Date(createdAt).getTime();
  const span = Math.max(new Date(now).getTime() - start, 60_000);
  return new Date(start + Math.floor((span * index) / total)).toISOString();
}

function makeHistory(
  orderId: string,
  statuses: OrderStatus[],
  createdAt: string,
  now: Date,
  note?: string,
): OrderStatusHistory[] {
  return statuses.map((status, index) => ({
    id: createId("hst_"),
    orderId,
    previousStatus: index === 0 ? null : statuses[index - 1],
    newStatus: status,
    changedBy: index === 0 ? "system" : status === "completed" ? "customer" : "partner",
    ...(note && index === statuses.length - 1 ? { note } : {}),
    createdAt:
      index === 0
        ? createdAt
        : historyTimestamp(createdAt, index, statuses.length, now),
  }));
}

interface MakeOrderInput {
  suffix: string;
  parts: JakartaDateParts;
  customer: User;
  partner: Partner;
  service: LaundryService;
  estimatedWeightKg: number;
  fulfillmentMethod: FulfillmentMethod;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  statuses: OrderStatus[];
  now: Date;
  pickupAddress?: PickupAddress;
  scheduledAt?: string;
  rejectionReason?: string;
}

function makeOrder(input: MakeOrderInput): {
  order: Order;
  history: OrderStatusHistory[];
} {
  const price = calculatePrice({
    pricePerKg: input.service.pricePerKg,
    minimumChargeKg: input.service.minimumChargeKg,
    estimatedWeightKg: input.estimatedWeightKg,
    fulfillmentMethod: input.fulfillmentMethod,
    deliveryFee: input.partner.deliveryFee,
    commissionRate: COMMISSION_RATE,
  });

  const history = makeHistory(
    createId("ord_"),
    input.statuses,
    input.createdAt,
    input.now,
    input.rejectionReason,
  );
  const updatedAt = history[history.length - 1].createdAt;
  const dateCode = `${input.parts.year}${String(input.parts.month).padStart(2, "0")}${String(input.parts.day).padStart(2, "0")}`;

  const order: Order = {
    id: history[0].orderId,
    orderCode: `${ORDER_CODE_PREFIX}-${dateCode}-${input.suffix}`,
    customerId: input.customer.id,
    partnerId: input.partner.id,
    serviceId: input.service.id,
    customerNameSnapshot: input.customer.fullName,
    customerPhoneSnapshot: input.customer.phone,
    partnerNameSnapshot: input.partner.businessName,
    serviceNameSnapshot: input.service.name,
    serviceTypeSnapshot: input.service.type,
    pricePerKgSnapshot: input.service.pricePerKg,
    minimumChargeKgSnapshot: input.service.minimumChargeKg,
    commissionRateSnapshot: COMMISSION_RATE,
    estimatedWeightKg: input.estimatedWeightKg,
    billableWeightKg: price.billableWeightKg,
    fulfillmentMethod: input.fulfillmentMethod,
    ...(input.pickupAddress ? { pickupAddress: input.pickupAddress } : {}),
    ...(input.scheduledAt ? { scheduledAt: input.scheduledAt } : {}),
    laundrySubtotal: price.laundrySubtotal,
    deliveryFee: price.deliveryFee,
    totalPrice: price.totalPrice,
    commissionAmount: price.commissionAmount,
    partnerNetAmount: price.partnerNetAmount,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    status: input.status,
    ...(input.rejectionReason ? { rejectionReason: input.rejectionReason } : {}),
    ...(input.status === "completed" ? { completedAt: updatedAt } : {}),
    createdAt: input.createdAt,
    updatedAt,
  };

  return { order, history };
}

function makePayment(
  order: Order,
  status: PaymentStatus,
  now: Date,
): Payment {
  return {
    id: createId("pay_"),
    orderId: order.id,
    method: order.paymentMethod,
    amount: order.totalPrice,
    status,
    ...(order.paymentMethod === "digital_simulated"
      ? { reference: `SIM-${order.orderCode.slice(-4)}` }
      : {}),
    ...(status === "paid" ? { paidAt: order.createdAt } : {}),
    ...(status === "refunded"
      ? { refundedAt: jakartaIso(jakartaParts(now), 0, 12) }
      : {}),
    createdAt: order.createdAt,
  };
}

export async function buildSeedData(now: Date): Promise<ClairWashData> {
  const parts = jakartaParts(now);
  const at = (dayOffset: number, hour: number, minute = 0) =>
    jakartaIso(parts, dayOffset, hour, minute);
  const stamp = nowIso(now);
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const rani = makeUser({
    role: "customer",
    fullName: "Rani Pratiwi",
    email: "customer@clairwash.demo",
    phone: "0812-0000-0001",
    now: stamp,
  });
  const dimas = makeUser({
    role: "customer",
    fullName: "Dimas Saputra",
    email: "customer2@clairwash.demo",
    phone: "0812-0000-0002",
    now: stamp,
  });
  const siti = makeUser({
    role: "customer",
    fullName: "Siti Maharani",
    email: "customer3@clairwash.demo",
    phone: "0812-0000-0003",
    now: stamp,
  });
  const ownerA = makeUser({
    role: "partner",
    fullName: "Rizky Ananda",
    email: "partner-a@clairwash.demo",
    phone: "0812-0000-0004",
    now: stamp,
  });
  const ownerB = makeUser({
    role: "partner",
    fullName: "Nadia Kusuma",
    email: "partner-b@clairwash.demo",
    phone: "0812-0000-0005",
    now: stamp,
  });
  const ownerC = makeUser({
    role: "partner",
    fullName: "Farhan Maulana",
    email: "partner-c@clairwash.demo",
    phone: "0812-0000-0006",
    now: stamp,
  });
  const admin = makeUser({
    role: "admin",
    fullName: "Admin ClairWash",
    email: "admin@clairwash.demo",
    phone: "0812-0000-0007",
    now: stamp,
  });

  const users = [rani, dimas, siti, ownerA, ownerB, ownerC, admin];
  const credentials = users.map((user) => makeCredentials(user, passwordHash));

  const partnerA: Partner = {
    id: createId("ptn_"),
    ownerId: ownerA.id,
    businessName: "Segar Laundry Kampus",
    description: "Laundry kampus dengan layanan cuci, setrika, dan antar jemput.",
    address: "Jl. Contoh Jekan Raya No. 7, Jekan Raya",
    area: "Jekan Raya",
    serviceAreas: ["Jekan Raya"],
    phone: "0812-0000-0004",
    operatingHours: { open: "07:00", close: "21:00" },
    minimumWeight: 2,
    deliveryFee: 10_000,
    pickupDeliveryAvailable: true,
    dropoffPickupAvailable: true,
    isOpen: true,
    isActive: true,
    ratingDummy: 4.7,
    imageUrl: "/images/partners/partner-a.svg",
    createdAt: stamp,
    updatedAt: stamp,
  };
  const partnerB: Partner = {
    id: createId("ptn_"),
    ownerId: ownerB.id,
    businessName: "Bersih Cepat Express",
    description: "Layanan cepat untuk cucian harian dengan proses singkat.",
    address: "Jl. Contoh Pahandut No. 18, Pahandut",
    area: "Pahandut",
    serviceAreas: ["Pahandut"],
    phone: "0812-0000-0005",
    operatingHours: { open: "06:00", close: "22:00" },
    minimumWeight: 1,
    deliveryFee: 12_000,
    pickupDeliveryAvailable: true,
    dropoffPickupAvailable: true,
    isOpen: true,
    isActive: true,
    ratingDummy: 4.5,
    imageUrl: "/images/partners/partner-b.svg",
    createdAt: stamp,
    updatedAt: stamp,
  };
  const partnerC: Partner = {
    id: createId("ptn_"),
    ownerId: ownerC.id,
    businessName: "Kinclong Home Laundry",
    description: "Laundry rumahan dengan fokus pada cucian keluarga.",
    address: "Jl. Contoh Bukit Batu No. 3, Bukit Batu",
    area: "Bukit Batu",
    serviceAreas: ["Bukit Batu"],
    phone: "0812-0000-0006",
    operatingHours: { open: "08:00", close: "20:00" },
    minimumWeight: 3,
    deliveryFee: 0,
    pickupDeliveryAvailable: false,
    dropoffPickupAvailable: true,
    isOpen: true,
    isActive: true,
    ratingDummy: 4.3,
    imageUrl: "/images/partners/partner-c.svg",
    createdAt: stamp,
    updatedAt: stamp,
  };
  const partners = [partnerA, partnerB, partnerC];

  const serviceA1 = makeService(partnerA, "Wash Only", "wash_only", 5_000, 3, 24, "Cuci bersih tanpa setrika.");
  const serviceA2 = makeService(partnerA, "Wash and Iron", "wash_and_iron", 7_000, 3, 48, "Cuci dan setrika rapi.");
  const serviceA3 = makeService(partnerA, "Iron Only", "iron_only", 4_000, 2, 12, "Setrika pakaian yang sudah bersih.");
  const serviceB1 = makeService(partnerB, "Wash Only", "wash_only", 6_000, 2, 12, "Cuci cepat tanpa setrika.");
  const serviceB2 = makeService(partnerB, "Wash and Iron", "wash_and_iron", 8_500, 2, 24, "Cuci dan setrika ekspres.");
  const serviceC1 = makeService(partnerC, "Wash Only", "wash_only", 4_500, 4, 48, "Cuci rumahan hemat.");
  const serviceC2 = makeService(partnerC, "Wash and Iron", "wash_and_iron", 6_000, 4, 72, "Cuci dan setrika rumahan.");
  const serviceC3 = makeService(partnerC, "Iron Only", "iron_only", 3_500, 3, 24, "Setrika pakaian rumahan.");
  const services = [
    serviceA1,
    serviceA2,
    serviceA3,
    serviceB1,
    serviceB2,
    serviceC1,
    serviceC2,
    serviceC3,
  ];

  const addressRaniKos = makeAddress(rani, "Kos", "Jl. Contoh Kampus No. 12, Jekan Raya");
  const addressRaniHome = makeAddress(rani, "Rumah", "Jl. Contoh Pahandut No. 5, Pahandut");
  const addressDimas = makeAddress(dimas, "Rumah", "Jl. Contoh Pahandut No. 21, Pahandut");
  const addressSiti = makeAddress(siti, "Kontrakan", "Jl. Contoh Bukit Batu No. 8, Bukit Batu");
  const addresses = [addressRaniKos, addressRaniHome, addressDimas, addressSiti];

  const first = makeOrder({
    suffix: "0001",
    parts,
    customer: rani,
    partner: partnerA,
    service: serviceA2,
    estimatedWeightKg: 3.4,
    fulfillmentMethod: "pickup_delivery",
    paymentMethod: "digital_simulated",
    paymentStatus: "paid",
    status: "completed",
    createdAt: at(-5, 9),
    statuses: [
      "pending_partner_confirmation",
      "confirmed",
      "awaiting_pickup",
      "picked_up",
      "received_at_partner",
      "washing",
      "drying",
      "ironing",
      "ready",
      "out_for_delivery",
      "completed",
    ],
    now,
    pickupAddress: pickupSnapshot(addressRaniKos),
    scheduledAt: at(-5, 10),
  });
  const second = makeOrder({
    suffix: "0002",
    parts,
    customer: dimas,
    partner: partnerB,
    service: serviceB1,
    estimatedWeightKg: 2.5,
    fulfillmentMethod: "dropoff_pickup",
    paymentMethod: "cash",
    paymentStatus: "unpaid",
    status: "washing",
    createdAt: at(-1, 9),
    statuses: [
      "pending_partner_confirmation",
      "confirmed",
      "awaiting_customer_dropoff",
      "received_at_partner",
      "washing",
    ],
    now,
  });
  const third = makeOrder({
    suffix: "0003",
    parts,
    customer: siti,
    partner: partnerC,
    service: serviceC3,
    estimatedWeightKg: 3,
    fulfillmentMethod: "dropoff_pickup",
    paymentMethod: "cash",
    paymentStatus: "unpaid",
    status: "awaiting_customer_pickup",
    createdAt: at(-2, 9),
    statuses: [
      "pending_partner_confirmation",
      "confirmed",
      "awaiting_customer_dropoff",
      "received_at_partner",
      "ironing",
      "ready",
      "awaiting_customer_pickup",
    ],
    now,
  });
  const fourth = makeOrder({
    suffix: "0004",
    parts,
    customer: rani,
    partner: partnerB,
    service: serviceB2,
    estimatedWeightKg: 4.2,
    fulfillmentMethod: "pickup_delivery",
    paymentMethod: "digital_simulated",
    paymentStatus: "paid",
    status: "pending_partner_confirmation",
    createdAt: stamp,
    statuses: ["pending_partner_confirmation"],
    now,
    pickupAddress: pickupSnapshot(addressRaniHome),
    scheduledAt: at(1, 10),
  });
  const fifth = makeOrder({
    suffix: "0005",
    parts,
    customer: dimas,
    partner: partnerA,
    service: serviceA1,
    estimatedWeightKg: 5,
    fulfillmentMethod: "pickup_delivery",
    paymentMethod: "digital_simulated",
    paymentStatus: "refunded",
    status: "rejected",
    createdAt: at(-2, 9),
    statuses: ["pending_partner_confirmation", "rejected"],
    now,
    pickupAddress: pickupSnapshot(addressDimas),
    scheduledAt: at(-2, 10),
    rejectionReason: "Kapasitas hari ini penuh",
  });

  const orders = [first.order, second.order, third.order, fourth.order, fifth.order];
  const orderHistory = [
    ...first.history,
    ...second.history,
    ...third.history,
    ...fourth.history,
    ...fifth.history,
  ];
  const payments = [
    makePayment(first.order, "paid", now),
    makePayment(second.order, "unpaid", now),
    makePayment(third.order, "unpaid", now),
    makePayment(fourth.order, "paid", now),
    makePayment(fifth.order, "refunded", now),
  ];
  const notifications: Notification[] = orders.map((order) => ({
    id: createId("ntf_"),
    userId: order.customerId,
    orderId: order.id,
    message: `Pesanan ${order.orderCode}: ${STATUS_LABELS[order.status]}.`,
    createdAt: order.updatedAt,
  }));

  const settings: PlatformSettings = {
    id: SETTINGS_ID,
    commissionRate: COMMISSION_RATE,
    serviceFee: 0,
    platformName: "ClairWash",
    supportPhone: "0812-0000-0007",
    operatingArea: "Palangka Raya",
  };

  return {
    users,
    credentials,
    partners,
    services,
    addresses,
    orders,
    orderHistory,
    payments,
    notifications,
    settings,
    meta: createAppMeta(now, orders.length),
  };
}

async function rebuildSeed(
  container: ServiceContainer,
  now: Date,
): Promise<Result<boolean>> {
  const data = await buildSeedData(now);
  const integrity = validateDataIntegrity(data);

  if (!integrity.ok) {
    return err(
      createError(
        "DATA_INTEGRITY",
        `Seed tidak konsisten: ${integrity.error.map((problem) => problem.message).join("; ")}`,
      ),
    );
  }

  const { repositories } = container;
  const writes: Result<unknown>[] = [
    repositories.users.replaceAll(data.users),
    repositories.credentials.replaceAll(data.credentials),
    repositories.partners.replaceAll(data.partners),
    repositories.services.replaceAll(data.services),
    repositories.addresses.replaceAll(data.addresses),
    repositories.orders.replaceAll(data.orders),
    repositories.orderHistory.replaceAll(data.orderHistory),
    repositories.payments.replaceAll(data.payments),
    repositories.notifications.replaceAll(data.notifications),
    repositories.settings.replaceAll([data.settings]),
    repositories.meta.replaceAll([data.meta]),
  ];

  for (const write of writes) {
    if (!write.ok) {
      return err(write.error);
    }
  }

  return ok(true);
}

export async function seedIfNeeded(
  container: ServiceContainer,
  options: { now?: Date } = {},
): Promise<Result<boolean>> {
  const repositoryLists = [
    container.repositories.users,
    container.repositories.credentials,
    container.repositories.partners,
    container.repositories.services,
    container.repositories.addresses,
    container.repositories.orders,
    container.repositories.orderHistory,
    container.repositories.payments,
    container.repositories.notifications,
    container.repositories.settings,
    container.repositories.meta,
  ];

  for (const repository of repositoryLists) {
    const result = repository.getAll();

    if (!result.ok) {
      if (result.error.code === "STORAGE_CORRUPT") {
        return rebuildSeed(container, options.now ?? new Date());
      }
      return err(result.error);
    }
  }

  const metaResult = container.repositories.meta.getById(META_ID);

  if (!metaResult.ok) {
    return err(metaResult.error);
  }

  if (isMetaCurrent(metaResult.value)) {
    return ok(false);
  }

  return rebuildSeed(container, options.now ?? new Date());
}

export async function resetDemoData(
  container: ServiceContainer,
  options: { now?: Date } = {},
): Promise<Result<boolean>> {
  return rebuildSeed(container, options.now ?? new Date());
}

export const reseedDemoData = resetDemoData;
