"use client";

import Link from "next/link";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Inbox,
  Wallet,
} from "lucide-react";
import { PartnerInactiveBanner } from "@/components/partner/partner-inactive-banner";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatCard } from "@/components/ui/stat-card";
import { usePartnerDashboardStats } from "@/hooks/use-partner-dashboard";
import { usePartnerOrders } from "@/hooks/use-partner-orders";
import { usePartnerProfile } from "@/hooks/use-partner-profile";
import { useSession } from "@/hooks/use-session";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";

export function PartnerDashboard() {
  const { user } = useSession();
  const actorUserId = user?.id ?? null;
  const stats = usePartnerDashboardStats(actorUserId);
  const orders = usePartnerOrders(actorUserId);
  const profile = usePartnerProfile(actorUserId);

  if (!stats.data || stats.isLoading || orders.isLoading) {
    return (
      <div className="space-y-5" role="status">
        <span className="sr-only">Memuat dashboard mitra...</span>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((item) => (
            <LoadingSkeleton key={item} className="h-28 rounded-card" />
          ))}
        </div>
        <LoadingSkeleton className="h-64 rounded-card" />
      </div>
    );
  }

  if (stats.error) {
    return <QueryErrorState message={stats.error} onRetry={stats.retry} />;
  }

  if (orders.error) {
    return <QueryErrorState message={orders.error} onRetry={orders.retry} />;
  }

  const recent = (orders.data ?? []).slice(0, 5);

  return (
    <div className="space-y-6">
      {profile.data ? (
        <PartnerInactiveBanner isActive={profile.data.isActive} />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Pesanan baru"
          value={String(stats.data.newOrders)}
          description="Menunggu konfirmasi"
          icon={Inbox}
          tone="waiting"
        />
        <StatCard
          label="Pesanan aktif"
          value={String(stats.data.activeOrders)}
          description="Sedang diproses"
          icon={ClipboardList}
        />
        <StatCard
          label="Pesanan selesai"
          value={String(stats.data.completedOrders)}
          icon={CheckCircle2}
          tone="accent"
        />
        <StatCard
          label="Total transaksi"
          value={formatRupiah(stats.data.grossTotal)}
          description="Dari pesanan selesai"
          icon={CircleDollarSign}
        />
        <StatCard
          label="Estimasi pendapatan"
          value={formatRupiah(stats.data.estimatedNet)}
          description="Setelah komisi"
          icon={Wallet}
          tone="accent"
        />
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Pesanan Terbaru</CardTitle>
            <Link
              href="/partner/orders"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
            >
              Lihat semua
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {recent.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Belum ada pesanan"
                description="Pesanan pelanggan akan muncul di sini setelah masuk ke usaha Anda."
              />
            ) : (
              recent.map((order) => (
                <Link
                  key={order.id}
                  href={`/partner/orders/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line-200 px-4 py-3 transition-colors hover:border-primary-600"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-navy-900">
                      {order.orderCode}
                    </p>
                    <p className="mt-1 text-xs text-body">
                      {order.customerNameSnapshot} · {formatDateTime(order.createdAt)} WIB
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge tone={STATUS_TONES[order.status]}>
                      {STATUS_LABELS[order.status]}
                    </StatusBadge>
                    <span className="text-sm font-semibold text-navy-900">
                      {formatRupiah(order.totalPrice)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/partner/orders" className={buttonStyles("primary", "sm")}>
              Kelola Pesanan
            </Link>
            <Link href="/partner/services" className={buttonStyles("secondary", "sm")}>
              Kelola Layanan
            </Link>
            <Link href="/partner/earnings" className={buttonStyles("secondary", "sm")}>
              Lihat Pendapatan
            </Link>
          </div>
        </CardContent>
      </Card>

      <p className="flex items-start gap-2 text-xs text-body">
        <Ban aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        Semua angka dihitung dari pesanan yang sudah selesai dan snapshot
        historisnya. Perubahan harga layanan tidak mengubah pesanan lama.
      </p>
    </div>
  );
}
