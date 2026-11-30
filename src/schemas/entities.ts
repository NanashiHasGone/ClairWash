import { z } from "zod";
import {
  ADJUSTMENT_DECISIONS,
  ADJUSTMENT_RESULTS,
  FULFILLMENT_METHODS,
  ORDER_STATUSES,
  PAYMENT_KINDS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  ROLES,
  SERVICE_TYPES,
  USER_STATUSES,
  type Address,
  type AppMeta,
  type ClairWashData,
  type Credentials,
  type LaundryService,
  type Notification,
  type Order,
  type OrderAdjustment,
  type OrderStatusHistory,
  type Partner,
  type Payment,
  type PlatformSettings,
  type User,
} from "@/types/entities";

const isoDate = z.string().datetime();

export const userSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  role: z.enum(ROLES),
  status: z.enum(USER_STATUSES),
  createdAt: isoDate,
  updatedAt: isoDate,
}) satisfies z.ZodType<User>;

export const credentialsSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  passwordHash: z.string().min(1),
  createdAt: isoDate,
  updatedAt: isoDate,
}) satisfies z.ZodType<Credentials>;

export const partnerSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  businessName: z.string().min(1),
  description: z.string(),
  address: z.string().min(1),
  area: z.string().min(1),
  serviceAreas: z.array(z.string().min(1)),
  phone: z.string().min(1),
  operatingHours: z.object({
    open: z.string().regex(/^\d{2}:\d{2}$/),
    close: z.string().regex(/^\d{2}:\d{2}$/),
  }),
  minimumWeight: z.number().positive(),
  deliveryFee: z.number().nonnegative(),
  pickupDeliveryAvailable: z.boolean(),
  dropoffPickupAvailable: z.boolean(),
  isOpen: z.boolean(),
  isActive: z.boolean(),
  ratingDummy: z.number().min(0).max(5),
  imageUrl: z.string().min(1),
  createdAt: isoDate,
  updatedAt: isoDate,
}) satisfies z.ZodType<Partner>;

export const laundryServiceSchema = z.object({
  id: z.string().min(1),
  partnerId: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(SERVICE_TYPES),
  description: z.string(),
  pricePerKg: z.number().nonnegative(),
  minimumChargeKg: z.number().positive(),
  estimatedHours: z.number().positive(),
  isActive: z.boolean(),
}) satisfies z.ZodType<LaundryService>;

export const addressSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  label: z.string().min(1),
  recipientName: z.string().min(1),
  phone: z.string().min(1),
  fullAddress: z.string().min(1),
  notes: z.string().optional(),
}) satisfies z.ZodType<Address>;

const pickupAddressSchema = z.object({
  recipientName: z.string().min(1),
  phone: z.string().min(1),
  fullAddress: z.string().min(1),
  notes: z.string().optional(),
});

export const orderSchema = z.object({
  id: z.string().min(1),
  orderCode: z.string().regex(/^CW-\d{8}-\d{4}$/),
  customerId: z.string().min(1),
  partnerId: z.string().min(1),
  serviceId: z.string().min(1),
  customerNameSnapshot: z.string().min(1),
  customerPhoneSnapshot: z.string().min(1),
  partnerNameSnapshot: z.string().min(1),
  serviceNameSnapshot: z.string().min(1),
  serviceTypeSnapshot: z.enum(SERVICE_TYPES),
  pricePerKgSnapshot: z.number().nonnegative(),
  minimumChargeKgSnapshot: z.number().positive(),
  commissionRateSnapshot: z.number().nonnegative(),
  estimatedWeightKg: z.number().positive(),
  actualWeightKg: z.number().positive().optional(),
  weightVerifiedAt: isoDate.optional(),
  billableWeightKg: z.number().positive(),
  fulfillmentMethod: z.enum(FULFILLMENT_METHODS),
  pickupAddress: pickupAddressSchema.optional(),
  scheduledAt: isoDate.optional(),
  laundrySubtotal: z.number().nonnegative(),
  deliveryFee: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  commissionAmount: z.number().nonnegative(),
  partnerNetAmount: z.number().nonnegative(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  status: z.enum(ORDER_STATUSES),
  notes: z.string().optional(),
  rejectionReason: z.string().optional(),
  cancellationReason: z.string().optional(),
  cancelledBy: z.string().optional(),
  completedAt: isoDate.optional(),
  createdAt: isoDate,
  updatedAt: isoDate,
}) satisfies z.ZodType<Order>;

export const orderStatusHistorySchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  previousStatus: z.enum(ORDER_STATUSES).nullable(),
  newStatus: z.enum(ORDER_STATUSES),
  changedBy: z.string().min(1),
  note: z.string().optional(),
  createdAt: isoDate,
}) satisfies z.ZodType<OrderStatusHistory>;

export const orderAdjustmentSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  estimatedWeightKg: z.number().positive(),
  actualWeightKg: z.number().positive(),
  previousTotalPrice: z.number().nonnegative(),
  adjustedTotalPrice: z.number().nonnegative(),
  differenceAmount: z.number().int(),
  result: z.enum(ADJUSTMENT_RESULTS),
  decision: z.enum(ADJUSTMENT_DECISIONS),
  requiredApproval: z.boolean(),
  recordedBy: z.string().min(1),
  decidedBy: z.string().min(1).optional(),
  createdAt: isoDate,
  decidedAt: isoDate.optional(),
}) satisfies z.ZodType<OrderAdjustment>;

export const paymentSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  kind: z.enum(PAYMENT_KINDS).default("initial"),
  method: z.enum(PAYMENT_METHODS),
  amount: z.number().nonnegative(),
  status: z.enum(PAYMENT_STATUSES),
  reference: z.string().optional(),
  paidAt: isoDate.optional(),
  refundedAt: isoDate.optional(),
  recordedBy: z.string().optional(),
  createdAt: isoDate,
}) satisfies z.ZodType<Payment>;

export const notificationSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  orderId: z.string().optional(),
  message: z.string().min(1),
  createdAt: isoDate,
  readAt: isoDate.optional(),
}) satisfies z.ZodType<Notification>;

export const platformSettingsSchema = z.object({
  id: z.string().min(1),
  commissionRate: z.number().nonnegative(),
  serviceFee: z.number().nonnegative(),
  platformName: z.string().min(1),
  supportPhone: z.string().min(1),
  operatingArea: z.string().min(1),
}) satisfies z.ZodType<PlatformSettings>;

export const appMetaSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.number().int().positive(),
  seededAt: isoDate,
  orderCounter: z.number().int().nonnegative(),
}) satisfies z.ZodType<AppMeta>;

export const clairWashDataSchema = z.object({
  users: z.array(userSchema),
  credentials: z.array(credentialsSchema),
  partners: z.array(partnerSchema),
  services: z.array(laundryServiceSchema),
  addresses: z.array(addressSchema),
  orders: z.array(orderSchema),
  orderHistory: z.array(orderStatusHistorySchema),
  orderAdjustments: z.array(orderAdjustmentSchema),
  payments: z.array(paymentSchema),
  notifications: z.array(notificationSchema),
  settings: platformSettingsSchema,
  meta: appMetaSchema,
}) satisfies z.ZodType<ClairWashData>;
