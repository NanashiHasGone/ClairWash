import { z } from "zod";

export const notificationUserIdSchema = z
  .string()
  .trim()
  .min(1, "Pengguna tidak valid.");

export const notificationIdSchema = z
  .string()
  .trim()
  .min(1, "Notifikasi tidak ditemukan.");
