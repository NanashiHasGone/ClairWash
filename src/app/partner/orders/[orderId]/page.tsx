import { Suspense } from "react";
import { PartnerOrderDetail } from "@/components/partner/partner-order-detail";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Detail Pesanan Mitra - ClairWash",
  description: "Lihat rincian dan kelola status pesanan usaha Anda.",
};

export default async function PartnerOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;

  return (
    <Suspense
      fallback={
        <p className="px-4 py-10 text-center text-sm text-body">
          Memuat detail pesanan...
        </p>
      }
    >
      <PartnerOrderDetail orderId={orderId} />
    </Suspense>
  );
}
