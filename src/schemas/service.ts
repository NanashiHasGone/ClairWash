import { z } from "zod";
import { SERVICE_TYPES } from "@/types/entities";

export const serviceIdSchema = z
  .string()
  .trim()
  .min(1, "Layanan tidak ditemukan.");

export const serviceInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama layanan minimal 2 karakter.")
      .max(60, "Nama layanan maksimal 60 karakter."),
    type: z.enum(SERVICE_TYPES, {
      message: "Jenis layanan tidak valid.",
    }),
    description: z
      .string()
      .trim()
      .max(300, "Deskripsi maksimal 300 karakter."),
    pricePerKg: z
      .number({ error: "Harga per kg harus berupa angka." })
      .nonnegative("Harga per kg tidak boleh negatif."),
    minimumChargeKg: z
      .number({ error: "Minimum tagihan harus berupa angka." })
      .positive("Minimum tagihan harus lebih dari nol."),
    estimatedHours: z
      .number({ error: "Estimasi jam harus berupa angka." })
      .positive("Estimasi jam harus lebih dari nol."),
    isActive: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.isActive && value.pricePerKg <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pricePerKg"],
        message: "Harga per kg harus lebih dari nol untuk layanan aktif.",
      });
    }
  });

export type ServiceInput = z.input<typeof serviceInputSchema>;
