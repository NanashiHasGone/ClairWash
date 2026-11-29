import { describe, expect, it } from "vitest";
import { serviceInputSchema } from "./service";
import {
  partnerProfileFormSchema,
  partnerProfileInputSchema,
} from "./partner";

const validService = {
  name: "Cuci Express",
  type: "wash_only" as const,
  description: "Cuci cepat tanpa setrika.",
  pricePerKg: 5_000,
  minimumChargeKg: 3,
  estimatedHours: 12,
  isActive: true,
};

const validProfile = {
  businessName: "Laundry Contoh",
  description: "Laundry wilayah Jekan Raya.",
  address: "Jl. Contoh No. 12, Jekan Raya",
  area: "Jekan Raya",
  serviceAreas: "Jekan Raya, Pahandut",
  phone: "081234567890",
  operatingHours: { open: "08:00", close: "17:30" },
  minimumWeight: 3,
  deliveryFee: 10_000,
  pickupDeliveryAvailable: true,
  dropoffPickupAvailable: false,
  isOpen: true,
  imageUrl: "/images/partners/partner-a.svg" as const,
};

describe("service input schema", () => {
  it("menerima layanan aktif dengan harga valid", () => {
    expect(serviceInputSchema.safeParse(validService).success).toBe(true);
  });

  it("menolak layanan aktif tanpa harga", () => {
    const result = serviceInputSchema.safeParse({
      ...validService,
      pricePerKg: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("Harga per kg");
    }
  });

  it("mengizinkan arsip dengan harga nol", () => {
    expect(
      serviceInputSchema.safeParse({
        ...validService,
        pricePerKg: 0,
        isActive: false,
      }).success,
    ).toBe(true);
  });
});

describe("partner profile schema", () => {
  it("menerima profil valid dan memecah area layanan", () => {
    expect(partnerProfileFormSchema.safeParse(validProfile).success).toBe(true);

    const result = partnerProfileInputSchema.safeParse({
      ...validProfile,
      serviceAreas: ["Jekan Raya", "Pahandut"],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.serviceAreas).toEqual(["Jekan Raya", "Pahandut"]);
    }
  });

  it("menolak jam tutup sebelum jam buka", () => {
    const result = partnerProfileFormSchema.safeParse({
      ...validProfile,
      operatingHours: { open: "17:00", close: "08:00" },
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain("Jam tutup");
    }
  });

  it("menolak profil tanpa metode penyerahan", () => {
    const result = partnerProfileFormSchema.safeParse({
      ...validProfile,
      pickupDeliveryAvailable: false,
      dropoffPickupAvailable: false,
    });

    expect(result.success).toBe(false);
  });
});
