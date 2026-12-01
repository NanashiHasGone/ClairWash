import type { AdjustmentDecision, AdjustmentResult } from "@/types/entities";

export const ADJUSTMENT_RESULT_LABELS: Record<AdjustmentResult, string> = {
  naik: "Berat naik",
  turun: "Berat turun",
  tidak_berubah: "Tidak berubah",
};

export const ADJUSTMENT_DECISION_LABELS: Record<AdjustmentDecision, string> = {
  menunggu: "Menunggu persetujuan",
  diterapkan_otomatis: "Diterapkan otomatis",
  disetujui: "Disetujui pelanggan",
  ditolak: "Ditolak pelanggan",
};
