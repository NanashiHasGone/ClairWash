import type { StatusTone } from "@/lib/constants/order-status";
import type {
  FulfillmentMethod,
  PaymentKind,
  PaymentMethod,
  PaymentStatus,
  ServiceType,
} from "@/types/entities";

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  wash_only: "Cuci Saja",
  wash_and_iron: "Cuci & Setrika",
  iron_only: "Setrika Saja",
};

export const FULFILLMENT_METHOD_LABELS: Record<FulfillmentMethod, string> = {
  pickup_delivery: "Antar-jemput",
  dropoff_pickup: "Drop-off & ambil",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Tunai saat pesanan selesai",
  digital_simulated: "Pembayaran digital (simulasi)",
};

export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  initial: "Pembayaran awal",
  top_up: "Kekurangan penimbangan",
  partial_refund: "Pengembalian sebagian",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Belum Dibayar",
  paid: "Lunas",
  failed: "Gagal",
  refunded: "Dikembalikan",
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, StatusTone> = {
  unpaid: "waiting",
  paid: "completed",
  failed: "rejected",
  refunded: "refunded",
};

export const PARTNER_IMAGE_URLS = [
  "/images/partners/partner-a.svg",
  "/images/partners/partner-b.svg",
  "/images/partners/partner-c.svg",
] as const;

export type PartnerImageUrl = (typeof PARTNER_IMAGE_URLS)[number];

export const PARTNER_IMAGE_OPTIONS: readonly {
  value: PartnerImageUrl;
  label: string;
}[] = [
  { value: PARTNER_IMAGE_URLS[0], label: "Ilustrasi Biru" },
  { value: PARTNER_IMAGE_URLS[1], label: "Ilustrasi Teal" },
  { value: PARTNER_IMAGE_URLS[2], label: "Ilustrasi Navy" },
];

export const PRICE_BAND_IDS = ["under_5000", "5000_7000", "above_7000"] as const;
export type PriceBandId = (typeof PRICE_BAND_IDS)[number];

export interface PriceBand {
  id: PriceBandId;
  label: string;
  min: number;
  max: number;
}

export const PRICE_BANDS: PriceBand[] = [
  { id: "under_5000", label: "Di bawah Rp5.000", min: 0, max: 4_999 },
  { id: "5000_7000", label: "Rp5.000 - Rp7.000", min: 5_000, max: 7_000 },
  { id: "above_7000", label: "Di atas Rp7.000", min: 7_001, max: Number.MAX_SAFE_INTEGER },
];
