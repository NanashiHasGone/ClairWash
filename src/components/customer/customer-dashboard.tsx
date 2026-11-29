"use client";

import Link from "next/link";
import { ArrowRight, Package, Search } from "lucide-react";
import { OrderCard } from "@/components/customer/order-card";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useCustomerOrders } from "@/hooks/use-customer-orders";
import { useSession } from "@/hooks/use-session";
import { ROLE_LABELS } from "@/lib/constants/roles";
import { filterOrders } from "@/lib/utils/order-list";

export function CustomerDashboard() {
  const { user, isReady } = useSession();
  const { data, isLoading, error, retry } = useCustomerOrders(user?.id ?? null);

  if (!isReady || isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat dashboard...</span>
        <LoadingSkeleton className="h-9 w-2/3" />
        <LoadingSkeleton className="mt-6 h-64 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk melanjutkan"
          description="Silakan masuk sebagai pelanggan untuk melihat ringkasan pesanan Anda."
          icon={Package}
        >
          <Link href="/login?next=/customer/dashboard" className={buttonStyles("primary")}>
            Masuk
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <QueryErrorState message={error} onRetry={retry} />
      </section>
    );
  }

  const orders = data ?? [];
  const activeOrders = filterOrders(orders, { tab: "active" });
  const latestActive = activeOrders[0] ?? null;
  const recentOrders = [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-sm font-medium text-primary-600">{ROLE_LABELS[user.role]}</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">
          Halo, {user.fullName}
        </h1>
        <p className="mt-2 text-sm text-body">
          Kelola pesanan dan temukan mitra laundry di sekitar Palangka Raya.
        </p>
      </div>

      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Pesanan Aktif Terbaru</CardTitle>
          <CardDescription>
            Pantau pesanan yang sedang berjalan dari mitra pilihan Anda.
          </CardDescription>
          <div className="mt-5">
            {latestActive ? (
              <OrderCard order={latestActive} />
            ) : (
              <EmptyState
                title="Belum ada pesanan aktif"
                description="Temukan mitra laundry dan buat pesanan baru untuk mulai memantau statusnya."
                icon={Package}
              >
                <Link href="/laundry" className={buttonStyles("primary")}>
                  Cari Laundry
                </Link>
              </EmptyState>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Pintasan</CardTitle>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link
              href="/laundry"
              className="flex min-h-20 items-center gap-3 rounded-control border border-line-200 p-4 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              <Search aria-hidden="true" className="h-5 w-5 text-primary-600" />
              <span className="text-sm font-semibold text-navy-900">Cari Laundry</span>
            </Link>
            <Link
              href="/customer/orders"
              className="flex min-h-20 items-center gap-3 rounded-control border border-line-200 p-4 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              <Package aria-hidden="true" className="h-5 w-5 text-primary-600" />
              <span className="text-sm font-semibold text-navy-900">Pesanan Saya</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Riwayat Ringkas</CardTitle>
          {recentOrders.length === 0 ? (
            <p className="mt-4 text-sm text-body">
              Belum ada pesanan. Riwayat pesanan Anda akan tampil di sini.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line-200">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/customer/orders/${order.id}`}
                    className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm transition-colors duration-150 hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy-900">
                        {order.orderCode}
                      </span>
                      <span className="block text-xs text-body">
                        {order.serviceNameSnapshot} · {order.partnerNameSnapshot}
                      </span>
                    </span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {recentOrders.length > 0 ? (
            <Link
              href="/customer/orders"
              className={`${buttonStyles("ghost", "sm")} mt-4`}
            >
              Lihat Semua Pesanan
            </Link>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
