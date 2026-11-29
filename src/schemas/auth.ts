import { z } from "zod";
import { normalizeEmail } from "@/lib/utils/validation";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid.")
    .transform(normalizeEmail),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const registerCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter."),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid.")
      .transform(normalizeEmail),
    phone: z.string().trim().min(8, "Nomor telepon minimal 8 karakter."),
    password: z.string().min(8, "Kata sandi minimal 8 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterCustomerInput = z.input<typeof registerCustomerSchema>;
