"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  Coins,
  Package,
  Receipt,
  Scale,
  Truck,
  Wallet,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { useAdminDashboardStats } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { adminDashboardNavigation } from "@/lib/constants/dashboard-navigation";
import { formatRupiah } from "@/lib/utils/currency";

export function AdminDashboard() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminDashboardStats(actorUserId);

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat statistik admin...</span>
        <LoadingSkeleton className="h-20 rounded-card" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
            <LoadingSkeleton key={item} className="h-28 rounded-card" />
          ))}
        </div>
      </section>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <EmptyState
        title="Akses admin diperlukan"
        description="Masuk sebagai admin untuk melihat ringkasan platform."
      >
        <Link href="/login?next=/admin/dashboard" className={buttonStyles("primary")}>
          Masuk sebagai Admin
        </Link>
      </EmptyState>
    );
  }

  if (error || !data) {
    return (
      <QueryErrorState
        message={error ?? "Statistik tidak tersedia."}
        onRetry={retry}
      />
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary-600">Ringkasan Platform</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">
          Dashboard Admin
        </h1>
        <p className="mt-2 text-sm text-body">
          Semua angka keuangan dihitung dari pesanan berstatus selesai.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Pesanan"
          value={String(data.totalOrders)}
          icon={Package}
        />
        <StatCard
          label="Pesanan Aktif"
          value={String(data.activeOrders)}
          icon={Clock3}
          tone="waiting"
        />
        <StatCard
          label="Pesanan Selesai"
          value={String(data.completedOrders)}
          icon={CheckCircle2}
          tone="accent"
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={String(data.awaitingApprovalOrders)}
          description="Penyesuaian berat oleh mitra"
          icon={Scale}
          tone="waiting"
        />
        <StatCard
          label="Nilai Transaksi"
          value={formatRupiah(data.totalTransactionValue)}
          description="Dari pesanan selesai"
          icon={Receipt}
        />
        <StatCard
          label="Komisi Platform"
          value={formatRupiah(data.commissionTotal)}
          description="Dari pesanan selesai"
          icon={Coins}
          tone="accent"
        />
        <StatCard
          label="Pendapatan Mitra"
          value={formatRupiah(data.partnerNetTotal)}
          description="Dari pesanan selesai"
          icon={Wallet}
        />
        <StatCard
          label="Biaya Antar"
          value={formatRupiah(data.deliveryTotal)}
          description="Dari pesanan selesai"
          icon={Truck}
        />
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Akses Cepat</CardTitle>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {adminDashboardNavigation
              .filter((item) => item.href !== "/admin/dashboard")
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-11 items-center gap-3 rounded-control border border-line-200 p-4 transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <item.icon aria-hidden="true" className="h-5 w-5 text-primary-600" />
                  <span className="text-sm font-semibold text-navy-900">
                    {item.label}
                  </span>
                </Link>
              ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Catatan Data Demo</CardTitle>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-body">
            Statistik memakai angka yang tersimpan pada setiap pesanan. Perubahan
            tarif komisi di pengaturan hanya berlaku untuk pesanan baru; pesanan
            lama tetap memakai angka historisnya.
          </p>
          <Link
            href="/admin/orders"
            className={`${buttonStyles("primary", "sm")} mt-4`}
          >
            Lihat Semua Pesanan
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
