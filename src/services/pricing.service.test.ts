import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import { formatWeightInput } from "@/lib/utils/number-input";
import {
  calculateAdjustedPrice,
  calculateBillableWeight,
  calculateCommission,
  calculatePrice,
  estimateWeightFromItems,
  selectCompletedOrders,
  summarizePartnerEarnings,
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

  it("mengestimasi berat dari kombinasi jumlah pakaian", () => {
    expect(
      estimateWeightFromItems({
        kaos: 2,
        celana_panjang: 1,
        handuk: 1,
      }),
    ).toBe(1.3);
  });

  it("mengembalikan nol untuk jumlah kosong atau nol", () => {
    expect(estimateWeightFromItems({})).toBe(0);
    expect(estimateWeightFromItems({ kaos: 0, jaket: 0 })).toBe(0);
  });

  it("mengabaikan jumlah negatif, bukan angka, dan jenis tidak dikenal", () => {
    expect(
      estimateWeightFromItems({
        kaos: -2,
        kemeja: Number.NaN,
        jaket: Number.POSITIVE_INFINITY,
        seprai: "1",
        jenis_asing: 99,
      }),
    ).toBe(0);
    expect(estimateWeightFromItems({ kaos: 1, jenis_asing: 99 })).toBe(0.2);
  });

  it("membulatkan estimasi ke satu angka desimal", () => {
    expect(estimateWeightFromItems({ seprai: 1, sarung_bantal: 1 })).toBe(1.1);
    expect(estimateWeightFromItems({ kaus_kaki: 1 })).toBe(0.1);
  });

  it("memformat estimasi sebagai input berat berkoma", () => {
    expect(formatWeightInput(1.3)).toBe("1,3");
    expect(formatWeightInput(0)).toBe("0,0");
    expect(formatWeightInput(Number.NaN)).toBe("0,0");
  });

  it("menghitung ulang harga dari berat aktual dengan snapshot yang sama", () => {
    const priceInput = {
      pricePerKg: baseInput.pricePerKg,
      minimumChargeKg: baseInput.minimumChargeKg,
      fulfillmentMethod: baseInput.fulfillmentMethod,
      deliveryFee: baseInput.deliveryFee,
      commissionRate: baseInput.commissionRate,
    };

    expect(calculateAdjustedPrice({ ...priceInput, actualWeightKg: 3.9 })).toEqual({
      billableWeightKg: 4,
      laundrySubtotal: 28_000,
      deliveryFee: 10_000,
      totalPrice: 38_000,
      commissionAmount: 2_800,
      partnerNetAmount: 25_200,
    });
    expect(calculateAdjustedPrice({ ...priceInput, actualWeightKg: 4.5 })).toEqual({
      billableWeightKg: 5,
      laundrySubtotal: 35_000,
      deliveryFee: 10_000,
      totalPrice: 45_000,
      commissionAmount: 3_500,
      partnerNetAmount: 31_500,
    });
    expect(calculateAdjustedPrice({ ...priceInput, actualWeightKg: 2.2 })).toEqual({
      billableWeightKg: 3,
      laundrySubtotal: 21_000,
      deliveryFee: 10_000,
      totalPrice: 31_000,
      commissionAmount: 2_100,
      partnerNetAmount: 18_900,
    });
  });

  it("mengagregasi pendapatan hanya dari pesanan selesai", async () => {
    const data = await buildSeedData(new Date("2026-11-29T09:00:00.000Z"));
    const completed = selectCompletedOrders(data.orders);
    const summary = summarizePartnerEarnings(data.orders);

    expect(completed.map((order) => order.orderCode.slice(-4))).toEqual([
      "0001",
    ]);
    expect(summary).toEqual({
      grossTotal: 38_000,
      commissionTotal: 2_800,
      netTotal: 25_200,
      deliveryTotal: 10_000,
      completedCount: 1,
    });
  });
});
