// TEMPORARY: the real three-step checkout replaces this placeholder in Fase 5B.
import { ComingSoon } from "@/components/shared/coming-soon";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Checkout Pesanan - ClairWash",
  description: "Konfirmasi pesanan laundry di ClairWash.",
};

export default function CheckoutPage() {
  return (
    <ComingSoon
      title="Checkout Pesanan"
      description="Di halaman ini nantinya Anda dapat mengatur layanan, berat cucian, metode penyerahan, alamat, jadwal, dan pembayaran simulasi sebelum pesanan dibuat."
      feature="checkout pesanan"
      backHref="/laundry"
      backLabel="Kembali ke Katalog"
    />
  );
}
