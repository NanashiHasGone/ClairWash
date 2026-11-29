import { CircleAlert } from "lucide-react";

export function PartnerInactiveBanner({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return null;
  }

  return (
    <div className="flex items-start gap-3 rounded-card border border-waiting-bg bg-waiting-bg px-4 py-3 text-sm text-waiting-ink">
      <CircleAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="font-semibold">Usaha Anda sedang nonaktif.</p>
        <p className="mt-1">
          Pesanan baru tidak dapat masuk. Pesanan yang sudah berjalan tetap dapat
          diselesaikan. Hubungi admin untuk mengaktifkan kembali usaha.
        </p>
      </div>
    </div>
  );
}
