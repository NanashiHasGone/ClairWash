import { Suspense } from "react";
import { AdminOrderDetail } from "@/components/admin/admin-order-detail";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Detail Pesanan Admin - ClairWash",
  description: "Lihat rincian pesanan, penimbangan, dan pembayaran.",
};

export default async function AdminOrderDetailPage({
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
      <AdminOrderDetail orderId={orderId} />
    </Suspense>
  );
}
