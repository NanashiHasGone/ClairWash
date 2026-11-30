export const ROLES = ["customer", "partner", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ["active", "inactive"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const SERVICE_TYPES = ["wash_only", "wash_and_iron", "iron_only"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const FULFILLMENT_METHODS = ["pickup_delivery", "dropoff_pickup"] as const;
export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number];

export const PAYMENT_METHODS = ["cash", "digital_simulated"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["unpaid", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_KINDS = ["initial", "top_up", "partial_refund"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const ADJUSTMENT_RESULTS = ["naik", "turun", "tidak_berubah"] as const;
export type AdjustmentResult = (typeof ADJUSTMENT_RESULTS)[number];

export const ADJUSTMENT_DECISIONS = [
  "menunggu",
  "diterapkan_otomatis",
  "disetujui",
  "ditolak",
] as const;
export type AdjustmentDecision = (typeof ADJUSTMENT_DECISIONS)[number];

export const ORDER_STATUSES = [
  "pending_partner_confirmation",
  "confirmed",
  "awaiting_pickup",
  "picked_up",
  "awaiting_customer_dropoff",
  "received_at_partner",
  "awaiting_customer_approval",
  "washing",
  "drying",
  "ironing",
  "ready",
  "out_for_delivery",
  "awaiting_customer_pickup",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Credentials {
  id: string;
  userId: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperatingHours {
  open: string;
  close: string;
}

export interface Partner {
  id: string;
  ownerId: string;
  businessName: string;
  description: string;
  address: string;
  area: string;
  serviceAreas: string[];
  phone: string;
  operatingHours: OperatingHours;
  minimumWeight: number;
  deliveryFee: number;
  pickupDeliveryAvailable: boolean;
  dropoffPickupAvailable: boolean;
  isOpen: boolean;
  isActive: boolean;
  ratingDummy: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface LaundryService {
  id: string;
  partnerId: string;
  name: string;
  type: ServiceType;
  description: string;
  pricePerKg: number;
  minimumChargeKg: number;
  estimatedHours: number;
  isActive: boolean;
}

export interface Address {
  id: string;
  customerId: string;
  label: string;
  recipientName: string;
  phone: string;
  fullAddress: string;
  notes?: string;
}

export interface PickupAddress {
  recipientName: string;
  phone: string;
  fullAddress: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderCode: string;
  customerId: string;
  partnerId: string;
  serviceId: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  partnerNameSnapshot: string;
  serviceNameSnapshot: string;
  serviceTypeSnapshot: ServiceType;
  pricePerKgSnapshot: number;
  minimumChargeKgSnapshot: number;
  commissionRateSnapshot: number;
  estimatedWeightKg: number;
  actualWeightKg?: number;
  weightVerifiedAt?: string;
  billableWeightKg: number;
  fulfillmentMethod: FulfillmentMethod;
  pickupAddress?: PickupAddress;
  scheduledAt?: string;
  laundrySubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  commissionAmount: number;
  partnerNetAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  notes?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  cancelledBy?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusHistory {
  id: string;
  orderId: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  changedBy: string;
  note?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  kind: PaymentKind;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  reference?: string;
  paidAt?: string;
  refundedAt?: string;
  recordedBy?: string;
  createdAt: string;
}

export interface OrderAdjustment {
  id: string;
  orderId: string;
  estimatedWeightKg: number;
  actualWeightKg: number;
  previousTotalPrice: number;
  adjustedTotalPrice: number;
  differenceAmount: number;
  result: AdjustmentResult;
  decision: AdjustmentDecision;
  requiredApproval: boolean;
  recordedBy: string;
  decidedBy?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  orderId?: string;
  message: string;
  createdAt: string;
  readAt?: string;
}

export interface PlatformSettings {
  id: string;
  commissionRate: number;
  serviceFee: number;
  platformName: string;
  supportPhone: string;
  operatingArea: string;
}

export interface AppMeta {
  id: string;
  schemaVersion: number;
  seededAt: string;
  orderCounter: number;
}

export interface Session {
  userId: string;
  role: Role;
}

export interface ClairWashData {
  users: User[];
  credentials: Credentials[];
  partners: Partner[];
  services: LaundryService[];
  addresses: Address[];
  orders: Order[];
  orderHistory: OrderStatusHistory[];
  orderAdjustments: OrderAdjustment[];
  payments: Payment[];
  notifications: Notification[];
  settings: PlatformSettings;
  meta: AppMeta;
}
