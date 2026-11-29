"use client";

import Link from "next/link";
import { CircleDollarSign, HandCoins, Receipt, Wallet } from "lucide-react";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { usePartnerEarnings } from "@/hooks/use-partner-dashboard";
import { usePartnerOrders } from "@/hooks/use-partner-orders";
import { useSession } from "@/hooks/use-session";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";

export function PartnerEarningsView() {
  const { user } = useSession();
  const actorUserId = user?.id ?? null;
  const earnings = usePartnerEarnings(actorUserId);
  const orders = usePartnerOrders(actorUserId);

  if (!earnings.data || earnings.isLoading || orders.isLoading) {
    return (
      <div className="space-y-5" role="status">
        <span className="sr-only">Memuat pendapatan...</span>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <LoadingSkeleton key={item} className="h-28 rounded-card" />
          ))}
        </div>
        <LoadingSkeleton className="h-64 rounded-card" />
      </div>
    );
  }

  if (earnings.error) {
    return <QueryErrorState message={earnings.error} onRetry={earnings.retry} />;
  }

  if (orders.error) {
    return <QueryErrorState message={orders.error} onRetry={orders.retry} />;
  }

  const summary = earnings.data;
  const completed = (orders.data ?? [])
    .filter((order) => order.status === "completed")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total transaksi"
          value={String(summary.completedCount)}
          description="Pesanan selesai"
          icon={Receipt}
        />
        <StatCard
          label="Pendapatan kotor"
          value={formatRupiah(summary.grossTotal)}
          icon={CircleDollarSign}
        />
        <StatCard
          label="Komisi platform"
          value={formatRupiah(summary.commissionTotal)}
          tone="waiting"
          icon={Wallet}
        />
        <StatCard
          label="Pendapatan bersih"
          value={formatRupiah(summary.netTotal)}
          description={`Ongkir dilaporkan terpisah: ${formatRupiah(summary.deliveryTotal)}`}
          tone="accent"
          icon={HandCoins}
        />
      </div>

      {completed.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="Belum ada transaksi selesai"
          description="Pendapatan muncul setelah pesanan berstatus Selesai."
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface-50 text-xs text-body">
              <tr>
                <th className="px-4 py-3 font-semibold">Pesanan</th>
                <th className="px-4 py-3 font-semibold">Selesai</th>
                <th className="px-4 py-3 text-right font-semibold">Bruto</th>
                <th className="px-4 py-3 text-right font-semibold">Komisi</th>
                <th className="px-4 py-3 text-right font-semibold">Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-200">
              {completed.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-medium text-navy-900">
                    <Link
                      href={`/partner/orders/${order.id}`}
                      className="hover:underline"
                    >
                      {order.orderCode}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-body">
                    {formatDateTime(order.updatedAt)} WIB
                  </td>
                  <td className="px-4 py-3 text-right text-navy-900">
                    {formatRupiah(order.totalPrice)}
                  </td>
                  <td className="px-4 py-3 text-right text-body">
                    {formatRupiah(order.commissionAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-navy-900">
                    {formatRupiah(order.partnerNetAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-body">
        Angka dihitung dari snapshot pesanan yang selesai, bukan dari harga
        layanan atau tarif komisi terkini.
      </p>
    </div>
  );
}
