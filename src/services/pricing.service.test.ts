import { describe, expect, it } from "vitest";
import {
  calculateBillableWeight,
  calculateCommission,
  calculatePrice,
} from "./pricing.service";

const baseInput = {
  pricePerKg: 7_000,
  minimumChargeKg: 3,
  estimatedWeightKg: 3.4,
  fulfillmentMethod: "pickup_delivery" as const,
  deliveryFee: 10_000,
  commissionRate: 10,
};

describe("pricing service", () => {
  it("menghitung contoh baku Lampiran A", () => {
    expect(calculatePrice(baseInput)).toEqual({
      billableWeightKg: 4,
      laundrySubtotal: 28_000,
      deliveryFee: 10_000,
      totalPrice: 38_000,
      commissionAmount: 2_800,
      partnerNetAmount: 25_200,
    });
  });

  it("mengenakan minimum tagihan untuk berat di bawah minimum", () => {
    expect(calculateBillableWeight(1.2, 3)).toBe(3);

    const result = calculatePrice({ ...baseInput, estimatedWeightKg: 1.2 });
    expect(result.billableWeightKg).toBe(3);
    expect(result.laundrySubtotal).toBe(21_000);
    expect(result.totalPrice).toBe(31_000);
  });

  it("tidak menambahkan biaya antar untuk drop-off", () => {
    const result = calculatePrice({
      ...baseInput,
      fulfillmentMethod: "dropoff_pickup",
    });

    expect(result.deliveryFee).toBe(0);
    expect(result.totalPrice).toBe(28_000);
  });

  it("komisi baru hanya memengaruhi perhitungan baru", () => {
    const oldOrder = calculatePrice(baseInput);
    const newOrder = calculatePrice({ ...baseInput, commissionRate: 15 });

    expect(oldOrder.commissionAmount).toBe(2_800);
    expect(newOrder.commissionAmount).toBe(4_200);
    expect(newOrder.totalPrice).toBe(oldOrder.totalPrice);
    expect(newOrder.laundrySubtotal).toBe(oldOrder.laundrySubtotal);
  });

  it("membulatkan berat ke atas dan komisi ke terdekat", () => {
    expect(calculateBillableWeight(3.01, 3)).toBe(4);
    expect(calculateCommission(25_500, 12.5)).toBe(3_188);
  });
});
