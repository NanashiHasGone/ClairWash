export type AppErrorCode =
  | "VALIDATION_FAILED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "FORBIDDEN"
  | "INVALID_TRANSITION"
  | "STORAGE_UNAVAILABLE"
  | "STORAGE_CORRUPT"
  | "STORAGE_QUOTA"
  | "DATA_INTEGRITY"
  | "INTERNAL";

export interface AppError {
  code: AppErrorCode;
  message: string;
  cause?: unknown;
}

const defaultMessages: Record<AppErrorCode, string> = {
  VALIDATION_FAILED: "Data yang dimasukkan tidak valid.",
  NOT_FOUND: "Data yang dicari tidak ditemukan.",
  CONFLICT: "Data tersebut sudah digunakan.",
  FORBIDDEN: "Anda tidak memiliki akses untuk melakukan ini.",
  INVALID_TRANSITION: "Perubahan status tersebut tidak diizinkan.",
  STORAGE_UNAVAILABLE: "Penyimpanan browser tidak tersedia.",
  STORAGE_CORRUPT: "Data tersimpan rusak dan perlu diisi ulang.",
  STORAGE_QUOTA: "Penyimpanan browser penuh.",
  DATA_INTEGRITY: "Data tidak konsisten.",
  INTERNAL: "Terjadi kesalahan tak terduga.",
};

export function createError(
  code: AppErrorCode,
  message?: string,
  cause?: unknown,
): AppError {
  const error: AppError = {
    code,
    message: message ?? defaultMessages[code],
  };

  if (cause !== undefined) {
    error.cause = cause;
  }

  return error;
}
