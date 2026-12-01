import { z } from "zod";

export const adminIdSchema = z.string().trim().min(1, "Identitas tidak valid.");

export const adminSettingsInputSchema = z.object({
  commissionRate: z
    .number({ message: "Komisi harus berupa angka." })
    .finite("Komisi harus berupa angka.")
    .min(0, "Komisi tidak boleh negatif.")
    .max(100, "Komisi maksimal 100 persen."),
  serviceFee: z
    .number({ message: "Biaya layanan harus berupa angka." })
    .int("Biaya layanan harus bilangan bulat.")
    .nonnegative("Biaya layanan tidak boleh negatif."),
  platformName: z.string().trim().min(2, "Nama platform minimal 2 karakter."),
  supportPhone: z.string().trim().min(8, "Nomor bantuan minimal 8 karakter."),
  operatingArea: z.string().trim().min(2, "Wilayah operasional wajib diisi."),
});

export type AdminSettingsInput = z.infer<typeof adminSettingsInputSchema>;
