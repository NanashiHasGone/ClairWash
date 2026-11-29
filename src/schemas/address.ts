import { z } from "zod";

export const addressIdSchema = z
  .string()
  .trim()
  .min(1, "Alamat tidak ditemukan.");

export const addressInputSchema = z.object({
  label: z.string().trim().min(1, "Label alamat wajib diisi.").max(40, "Label alamat maksimal 40 karakter."),
  recipientName: z
    .string()
    .trim()
    .min(2, "Nama penerima minimal 2 karakter.")
    .max(80, "Nama penerima maksimal 80 karakter."),
  phone: z
    .string()
    .trim()
    .min(8, "Nomor telepon minimal 8 karakter.")
    .max(30, "Nomor telepon maksimal 30 karakter."),
  fullAddress: z
    .string()
    .trim()
    .min(10, "Alamat lengkap minimal 10 karakter.")
    .max(300, "Alamat lengkap maksimal 300 karakter."),
  notes: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter.")
    .optional()
    .transform((value) => value || undefined),
});

export type AddressInput = z.input<typeof addressInputSchema>;
