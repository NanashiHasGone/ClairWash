import {
  GARMENT_WEIGHTS,
  type GarmentItemCounts,
} from "@/lib/constants/garment-weights";
import type { FulfillmentMethod, Order } from "@/types/entities";

export interface PriceInput {
  pricePerKg: number;
  minimumChargeKg: number;
  estimatedWeightKg: number;
  fulfillmentMethod: FulfillmentMethod;
  deliveryFee: number;
  commissionRate: number;
}

export interface AdjustedPriceInput extends Omit<PriceInput, "estimatedWeightKg"> {
  actualWeightKg: number;
}

export interface PriceBreakdown {
  billableWeightKg: number;
  laundrySubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  commissionAmount: number;
  partnerNetAmount: number;
}

export interface PartnerEarningsSummary {
  grossTotal: number;
  commissionTotal: number;
  netTotal: number;
  deliveryTotal: number;
  completedCount: number;
}

export function calculateBillableWeight(
  estimatedWeightKg: number,
  minimumChargeKg: number,
): number {
  return Math.max(Math.ceil(estimatedWeightKg), minimumChargeKg);
}

export function calculateCommission(
  laundrySubtotal: number,
  commissionRate: number,
): number {
  return Math.round((laundrySubtotal * commissionRate) / 100);
}

function calculatePriceFromBillableWeight(
  input: Omit<PriceInput, "estimatedWeightKg">,
  billableWeightKg: number,
): PriceBreakdown {
  const laundrySubtotal = billableWeightKg * input.pricePerKg;
  const deliveryFee =
    input.fulfillmentMethod === "pickup_delivery" ? input.deliveryFee : 0;
  const commissionAmount = calculateCommission(
    laundrySubtotal,
    input.commissionRate,
  );

  return {
    billableWeightKg,
    laundrySubtotal,
    deliveryFee,
    totalPrice: laundrySubtotal + deliveryFee,
    commissionAmount,
    partnerNetAmount: laundrySubtotal - commissionAmount,
  };
}

export function calculatePrice(input: PriceInput): PriceBreakdown {
  return calculatePriceFromBillableWeight(
    input,
    calculateBillableWeight(input.estimatedWeightKg, input.minimumChargeKg),
  );
}

export function calculateAdjustedPrice(input: AdjustedPriceInput): PriceBreakdown {
  return calculatePriceFromBillableWeight(
    input,
    calculateBillableWeight(input.actualWeightKg, input.minimumChargeKg),
  );
}

export function estimateWeightFromItems(items: GarmentItemCounts): number {
  let totalKg = 0;

  for (const garment of GARMENT_WEIGHTS) {
    const count = items[garment.id];

    if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
      continue;
    }

    totalKg += count * garment.kgPerItem;
  }

  return Math.round((totalKg + Number.EPSILON) * 10) / 10;
}

export function selectCompletedOrders(
  orders: readonly Order[],
): Order[] {
  return orders.filter((order) => order.status === "completed");
}

export function summarizePartnerEarnings(
  orders: readonly Order[],
): PartnerEarningsSummary {
  return selectCompletedOrders(orders).reduce<PartnerEarningsSummary>(
    (summary, order) => {
      return {
        grossTotal: summary.grossTotal + order.totalPrice,
        commissionTotal: summary.commissionTotal + order.commissionAmount,
        netTotal: summary.netTotal + order.partnerNetAmount,
        deliveryTotal: summary.deliveryTotal + order.deliveryFee,
        completedCount: summary.completedCount + 1,
      };
    },
    {
      grossTotal: 0,
      commissionTotal: 0,
      netTotal: 0,
      deliveryTotal: 0,
      completedCount: 0,
    },
  );
}
