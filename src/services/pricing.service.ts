import type { FulfillmentMethod } from "@/types/entities";

export interface PriceInput {
  pricePerKg: number;
  minimumChargeKg: number;
  estimatedWeightKg: number;
  fulfillmentMethod: FulfillmentMethod;
  deliveryFee: number;
  commissionRate: number;
}

export interface PriceBreakdown {
  billableWeightKg: number;
  laundrySubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  commissionAmount: number;
  partnerNetAmount: number;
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

export function calculatePrice(input: PriceInput): PriceBreakdown {
  const billableWeightKg = calculateBillableWeight(
    input.estimatedWeightKg,
    input.minimumChargeKg,
  );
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
