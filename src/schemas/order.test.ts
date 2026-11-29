import { describe, expect, it } from "vitest";
import {
  checkoutFormSchema,
  createOrderInputSchema,
  transitionOrderInputSchema,
} from "./order";

const validForm = {
  partnerId: "ptn_1",
  serviceId: "svc_1",
  weightInput: "3,4",
  fulfillmentMethod: "pickup_delivery" as const,
  addressMode: "saved" as const,
  addressId: "adr_1",
  recipientName: "Rani Pratiwi",
  phone: "0812-0000-0001",
  fullAddress: "Jl. Contoh Kampus No. 12",
  addressNotes: "",
  scheduledAt: "2026-11-30T10:00",
  notes: "",
  paymentMethod: "digital_simulated" as const,
};

const validInput = {
  customerId: "usr_1",
  partnerId: "ptn_1",
  serviceId: "svc_1",
  estimatedWeightKg: 3.4,
  fulfillmentMethod: "pickup_delivery" as const,
  addressId: "adr_1",
  scheduledAt: "2026-11-30T03:00:00.000Z",
  paymentMethod: "digital_simulated" as const,
};

describe("checkout form schema", () => {
  it("menerima berat dengan koma", () => {
    expect(checkoutFormSchema.safeParse(validForm).success).toBe(true);
  });

  it("menolak berat bukan angka", () => {
    const result = checkoutFormSchema.safeParse({
      ...validForm,
      weightInput: "abc",
    });

    expect(result.success).toBe(false);
  });

  it("mewajibkan alamat tersimpan saat mode saved dipilih", () => {
    const result = checkoutFormSchema.safeParse({
      ...validForm,
      addressId: undefined,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) => issue.path[0] === "addressId"),
      ).toBe(true);
    }
  });

  it("mewajibkan jadwal untuk pickup", () => {
    const result = checkoutFormSchema.safeParse({
      ...validForm,
      scheduledAt: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("create order input schema", () => {
  it("menerima input pickup yang lengkap", () => {
    expect(createOrderInputSchema.safeParse(validInput).success).toBe(true);
  });

  it("menolak berat NaN dan pickup tanpa jadwal", () => {
    expect(
      createOrderInputSchema.safeParse({
        ...validInput,
        estimatedWeightKg: Number.NaN,
      }).success,
    ).toBe(false);

    expect(
      createOrderInputSchema.safeParse({
        ...validInput,
        scheduledAt: undefined,
      }).success,
    ).toBe(false);
  });

  it("mengabaikan angka harga tambahan", () => {
    const result = createOrderInputSchema.safeParse({
      ...validInput,
      totalPrice: 1,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("totalPrice");
    }
  });
});

describe("transition order input schema", () => {
  it("menerima transisi dengan aktor dan pengguna yang sah", () => {
    expect(
      transitionOrderInputSchema.safeParse({
        orderId: "ord_1",
        to: "cancelled",
        actor: "customer",
        userId: "usr_1",
      }).success,
    ).toBe(true);
  });

  it("menolak aktor, status, atau id yang tidak valid", () => {
    expect(
      transitionOrderInputSchema.safeParse({
        orderId: "ord_1",
        to: "cancelled",
        actor: "system",
        userId: "usr_1",
      }).success,
    ).toBe(false);
    expect(
      transitionOrderInputSchema.safeParse({
        orderId: "ord_1",
        to: "unknown",
        actor: "customer",
        userId: "usr_1",
      }).success,
    ).toBe(false);
    expect(
      transitionOrderInputSchema.safeParse({
        orderId: "",
        to: "cancelled",
        actor: "customer",
        userId: "usr_1",
      }).success,
    ).toBe(false);
  });

  it("membatasi panjang alasan dan mengabaikan angka harga", () => {
    const result = transitionOrderInputSchema.safeParse({
      orderId: "ord_1",
      to: "rejected",
      actor: "partner",
      userId: "usr_2",
      note: "x".repeat(301),
      totalPrice: 1,
    });

    expect(result.success).toBe(false);

    const accepted = transitionOrderInputSchema.safeParse({
      orderId: "ord_1",
      to: "rejected",
      actor: "partner",
      userId: "usr_2",
      note: "Kapasitas penuh",
      totalPrice: 1,
    });
    expect(accepted.success).toBe(true);
    if (accepted.success) {
      expect(accepted.data).not.toHaveProperty("totalPrice");
    }
  });
});

