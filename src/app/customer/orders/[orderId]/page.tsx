import { Suspense } from "react";
import { CustomerOrderDetail } from "@/components/customer/customer-order-detail";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Detail Pesanan - ClairWash",
  description: "Lihat tracking, riwayat status, dan rincian pesanan Anda.",
};

export default async function OrderDetailPage({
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
      <CustomerOrderDetail orderId={orderId} />
    </Suspense>
  );
}
