import { z } from "zod";
import { PARTNER_IMAGE_URLS } from "@/lib/constants/catalog";

const partnerProfileBaseSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Nama usaha minimal 2 karakter.")
    .max(80, "Nama usaha maksimal 80 karakter."),
  description: z.string().trim().max(500, "Deskripsi maksimal 500 karakter."),
  address: z
    .string()
    .trim()
    .min(10, "Alamat lengkap minimal 10 karakter.")
    .max(300, "Alamat lengkap maksimal 300 karakter."),
  area: z
    .string()
    .trim()
    .min(2, "Area wajib diisi.")
    .max(60, "Area maksimal 60 karakter."),
  phone: z
    .string()
    .trim()
    .min(8, "Nomor telepon minimal 8 karakter.")
    .max(30, "Nomor telepon maksimal 30 karakter."),
  operatingHours: z.object({
    open: z
      .string()
      .regex(/^(?:[01]\d|2[0-3]):(?:00|30)$/, "Jam buka harus berformat HH:00 atau HH:30."),
    close: z
      .string()
      .regex(/^(?:[01]\d|2[0-3]):(?:00|30)$/, "Jam tutup harus berformat HH:00 atau HH:30."),
  }),
  minimumWeight: z
    .number({ error: "Minimum berat harus berupa angka." })
    .positive("Minimum berat harus lebih dari nol."),
  deliveryFee: z
    .number({ error: "Biaya antar harus berupa angka." })
    .nonnegative("Biaya antar tidak boleh negatif."),
  pickupDeliveryAvailable: z.boolean(),
  dropoffPickupAvailable: z.boolean(),
  isOpen: z.boolean(),
  imageUrl: z.enum(PARTNER_IMAGE_URLS, {
    message: "Pilih gambar usaha yang tersedia.",
  }),
});

interface ProfileRules {
  operatingHours: { open: string; close: string };
  pickupDeliveryAvailable: boolean;
  dropoffPickupAvailable: boolean;
}

function refineProfile(value: ProfileRules, context: z.RefinementCtx): void {
  if (value.operatingHours.open >= value.operatingHours.close) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["operatingHours", "close"],
      message: "Jam tutup harus setelah jam buka.",
    });
  }
  if (!value.pickupDeliveryAvailable && !value.dropoffPickupAvailable) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["dropoffPickupAvailable"],
      message: "Minimal satu metode penyerahan harus tersedia.",
    });
  }
}

export const partnerProfileFormSchema = partnerProfileBaseSchema
  .extend({
    serviceAreas: z.string().trim().min(1, "Area layanan wajib diisi."),
  })
  .superRefine(refineProfile);

export const partnerProfileInputSchema = partnerProfileBaseSchema
  .extend({
    serviceAreas: z
      .array(z.string().trim().min(1, "Area layanan tidak boleh kosong."))
      .min(1, "Area layanan wajib diisi."),
  })
  .superRefine(refineProfile);

export type PartnerProfileFormValues = z.input<typeof partnerProfileFormSchema>;
export type PartnerProfileInput = z.input<typeof partnerProfileInputSchema>;
