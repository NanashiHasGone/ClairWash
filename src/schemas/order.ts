import { z } from "zod";
import { parseJakartaDateTimeInput } from "@/lib/utils/date";
import { parseWeightInput } from "@/lib/utils/number-input";
import {
  FULFILLMENT_METHODS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  ROLES,
} from "@/types/entities";

const pickupAddressInputSchema = z.object({
  recipientName: z.string().trim().min(2, "Nama penerima minimal 2 karakter."),
  phone: z.string().trim().min(8, "Nomor telepon minimal 8 karakter."),
  fullAddress: z.string().trim().min(10, "Alamat lengkap minimal 10 karakter."),
  notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});

export const customerSnapshotSyncSchema = z.object({
  customerId: z.string().trim().min(1, "Pelanggan wajib diisi."),
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter."),
  phone: z.string().trim().min(8, "Nomor telepon minimal 8 karakter."),
});

export type CustomerSnapshotSyncInput = z.input<typeof customerSnapshotSyncSchema>;

export const createOrderInputSchema = z
  .object({
    customerId: z.string().trim().min(1, "Pelanggan wajib diisi."),
    partnerId: z.string().trim().min(1, "Mitra wajib diisi."),
    serviceId: z.string().trim().min(1, "Layanan wajib diisi."),
    estimatedWeightKg: z
      .number({ message: "Beratestimasi harus berupa angka." })
      .finite("Berat estimasi harus berupa angka.")
      .positive("Berat estimasi harus lebih dari 0."),
    fulfillmentMethod: z.enum(FULFILLMENT_METHODS),
    addressId: z.string().trim().min(1).optional(),
    pickupAddress: pickupAddressInputSchema.optional(),
    scheduledAt: z.string().datetime({ message: "Format jadwal tidak valid." }).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS),
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
  })
  .superRefine((input, context) => {
    if (input.fulfillmentMethod !== "pickup_delivery") {
      return;
    }

    if (input.addressId && input.pickupAddress) {
      context.addIssue({
        code: "custom",
        message: "Pilih salah satu antara alamat tersimpan atau alamat baru.",
        path: ["addressId"],
      });
    }

    if (!input.addressId && !input.pickupAddress) {
      context.addIssue({
        code: "custom",
        message: "Alamat penjemputan wajib diisi.",
        path: ["pickupAddress"],
      });
    }

    if (!input.scheduledAt) {
      context.addIssue({
        code: "custom",
        message: "Jadwal penjemputan wajib diisi.",
        path: ["scheduledAt"],
      });
    }
  });

export const checkoutFormSchema = z
  .object({
    partnerId: z.string().min(1),
    serviceId: z.string().min(1, "Pilih salah satu layanan."),
    weightInput: z
      .string()
      .trim()
      .min(1, "Estimasi berat wajib diisi.")
      .refine((value) => parseWeightInput(value) !== null, {
        message: "Berat harus angka positif, misalnya 3,4.",
      }),
    fulfillmentMethod: z.enum(FULFILLMENT_METHODS),
    addressMode: z.enum(["saved", "new"]),
    addressId: z.string().optional(),
    recipientName: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    fullAddress: z.string().trim().max(300).optional(),
    addressNotes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
    scheduledAt: z.string().optional(),
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
    paymentMethod: z.enum(PAYMENT_METHODS),
  })
  .superRefine((input, context) => {
    if (input.fulfillmentMethod !== "pickup_delivery") {
      return;
    }

    if (input.addressMode === "saved" && !input.addressId) {
      context.addIssue({
        code: "custom",
        message: "Pilih alamat tersimpan.",
        path: ["addressId"],
      });
    }

    if (input.addressMode === "new") {
      if (!input.recipientName || input.recipientName.trim().length < 2) {
        context.addIssue({
          code: "custom",
          message: "Nama penerima minimal 2 karakter.",
          path: ["recipientName"],
        });
      }
      if (!input.phone || input.phone.trim().length < 8) {
        context.addIssue({
          code: "custom",
          message: "Nomor telepon minimal 8 karakter.",
          path: ["phone"],
        });
      }
      if (!input.fullAddress || input.fullAddress.trim().length < 10) {
        context.addIssue({
          code: "custom",
          message: "Alamat lengkap minimal 10 karakter.",
          path: ["fullAddress"],
        });
      }
    }

    if (!input.scheduledAt || !parseJakartaDateTimeInput(input.scheduledAt)) {
      context.addIssue({
        code: "custom",
        message: "Pilih jadwal penjemputan yang valid.",
        path: ["scheduledAt"],
      });
    }
  });

export const transitionOrderInputSchema = z.object({
  orderId: z.string().trim().min(1, "Id pesanan wajib diisi."),
  to: z.enum(ORDER_STATUSES),
  actor: z.enum(ROLES),
  userId: z.string().trim().min(1, "Id pengguna wajib diisi."),
  note: z.string().trim().max(300, "Alasan maksimal 300 karakter.").optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;
export type CheckoutFormInput = z.input<typeof checkoutFormSchema>;
export type TransitionOrderSchemaInput = z.infer<typeof transitionOrderInputSchema>;
