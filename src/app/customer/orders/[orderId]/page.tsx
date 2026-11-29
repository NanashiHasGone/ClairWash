// TEMPORARY: order detail and tracking are replaced by the real page in Fase 5C.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata = {
  title: "Detail Pesanan - ClairWash",
  description: "Halaman detail pesanan pelanggan.",
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;

  return (
    <ComingSoon
      title="Detail Pesanan"
      description={`Halaman tracking dan riwayat pesanan sedang disiapkan pada Fase 5C. Pesanan dengan id ${orderId} sudah tersimpan dan dapat dilihat kembali melalui konfirmasi checkout.`}
      feature="detail pesanan"
      backHref="/customer/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
