"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Package, Search } from "lucide-react";
import { OrderCard } from "@/components/customer/order-card";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useCustomerOrders } from "@/hooks/use-customer-orders";
import { useSession } from "@/hooks/use-session";
import { STATUS_LABELS } from "@/lib/constants/order-status";
import {
  ORDER_TABS,
  ORDER_TAB_LABELS,
  countOrdersByTab,
  filterOrders,
} from "@/lib/utils/order-list";
import { ORDER_STATUSES, type OrderStatus } from "@/types/entities";

export function CustomerOrderList() {
  const { user, isReady } = useSession();
  const { data, isLoading, error, retry } = useCustomerOrders(user?.id ?? null);
  const [tab, setTab] = useState<(typeof ORDER_TABS)[number]>("active");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [query, setQuery] = useState("");

  const orders = useMemo(() => data ?? [], [data]);
  const counts = useMemo(() => countOrdersByTab(orders), [orders]);
  const visibleOrders = useMemo(
    () => filterOrders(orders, { tab, status, query }),
    [orders, tab, status, query],
  );

  if (!isReady || isLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat pesanan...</span>
        <LoadingSkeleton className="h-9 w-1/3" />
        <LoadingSkeleton className="mt-6 h-11 w-full" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <LoadingSkeleton key={item} className="h-72 w-full" />
          ))}
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk melihat pesanan"
          description="Silakan masuk sebagai pelanggan untuk memantau pesanan Anda."
          icon={Package}
        >
          <Link href="/login?next=/customer/orders" className={buttonStyles("primary")}>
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

  if (orders.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Belum ada pesanan"
          description="Pesanan Anda akan muncul di sini setelah memesan laundry dari mitra pilihan."
          icon={Package}
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Cari Laundry
          </Link>
        </EmptyState>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Pesanan Saya</h1>
        <p className="mt-2 text-sm text-body">
          Pantau status, lihat riwayat, dan kelola pesanan Anda.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Kategori pesanan">
        {ORDER_TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            onClick={() => setTab(item)}
            className={`min-h-11 rounded-control border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${
              tab === item
                ? "border-primary-600 bg-primary-600 text-white"
                : "border-line-200 bg-white text-navy-900 hover:bg-primary-50"
            }`}
          >
            {ORDER_TAB_LABELS[item]} ({counts[item]})
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-body"
          />
          <input
            type="search"
            name="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari kode pesanan, contoh CW-20261129-0001"
            aria-label="Cari kode pesanan"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white pr-3 pl-9 text-sm text-navy-900 outline-none transition-colors duration-150 placeholder:text-slate-400 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-100"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as OrderStatus | "all")}
          aria-label="Filter status pesanan"
          className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none transition-colors duration-150 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-100"
        >
          <option value="all">Semua status</option>
          {ORDER_STATUSES.map((item) => (
            <option key={item} value={item}>
              {STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Tidak ada pesanan yang cocok"
            description="Ubah tab, status, atau kata kunci pencarian untuk melihat pesanan lain."
            icon={Search}
          >
            <button
              type="button"
              onClick={() => {
                setTab("active");
                setStatus("all");
                setQuery("");
              }}
              className={buttonStyles("primary")}
            >
              Atur Ulang Filter
            </button>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </section>
  );
}
