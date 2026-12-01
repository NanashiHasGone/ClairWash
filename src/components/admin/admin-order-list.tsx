"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  AdminDataTable,
  AdminPagination,
  type AdminTableColumn,
} from "@/components/admin/admin-table";
import { QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAdminOrders } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { filterAndPaginate } from "@/lib/utils/admin-table";
import {
  ORDER_STATUSES,
  STATUS_LABELS,
  STATUS_TONES,
} from "@/lib/constants/order-status";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import type { Order } from "@/types/entities";

const columns: readonly AdminTableColumn<Order>[] = [
  {
    key: "code",
    header: "Kode",
    render: (order) => (
      <Link
        href={`/admin/orders/${order.id}`}
        className="font-semibold text-primary-600 hover:underline"
      >
        {order.orderCode}
      </Link>
    ),
  },
  {
    key: "customer",
    header: "Pelanggan",
    render: (order) => order.customerNameSnapshot,
  },
  {
    key: "partner",
    header: "Mitra",
    render: (order) => order.partnerNameSnapshot,
  },
  {
    key: "status",
    header: "Status",
    render: (order) => (
      <StatusBadge tone={STATUS_TONES[order.status]}>
        {STATUS_LABELS[order.status]}
      </StatusBadge>
    ),
  },
  {
    key: "total",
    header: "Total",
    render: (order) => formatRupiah(order.totalPrice),
  },
  {
    key: "createdAt",
    header: "Dibuat",
    render: (order) => formatDateTime(order.createdAt),
    hideOnMobile: true,
  },
];

export function AdminOrderListView({ orders }: { orders: readonly Order[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const view = useMemo(
    () =>
      filterAndPaginate(orders, {
        search,
        status,
        page,
        pageSize: 8,
        searchableText: (order) =>
          `${order.orderCode} ${order.customerNameSnapshot} ${order.partnerNameSnapshot} ${order.serviceNameSnapshot}`,
        statusValue: (order) => STATUS_LABELS[order.status],
      }),
    [orders, page, search, status],
  );

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
          Semua Pesanan
        </h1>
        <p className="mt-2 text-sm text-body">
          Pantau seluruh pesanan dari semua mitra. Klik kode pesanan untuk
          membuka detail.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Cari pesanan</span>
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-body"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari kode, pelanggan, atau mitra"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          />
        </label>
        <label className="block w-full sm:max-w-xs">
          <span className="sr-only">Filter status</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          >
            <option value="">Semua status</option>
            {ORDER_STATUSES.map((item) => (
              <option key={item} value={STATUS_LABELS[item]}>
                {STATUS_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <AdminDataTable
        columns={columns}
        rows={view.rows}
        getRowId={(order) => order.id}
        caption="Daftar semua pesanan ClairWash"
        emptyTitle={
          search || status ? "Pesanan tidak ditemukan" : "Belum ada pesanan"
        }
        emptyDescription={
          search || status
            ? "Coba kata kunci atau filter status lain."
            : "Pesanan yang dibuat pelanggan akan muncul di sini."
        }
      />

      <AdminPagination
        page={view.page}
        pageCount={view.pageCount}
        total={view.total}
        onPageChange={setPage}
      />
    </section>
  );
}

export function AdminOrderList() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminOrders(actorUserId);

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat daftar pesanan...</span>
        <LoadingSkeleton className="h-16 rounded-control" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </section>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  return <AdminOrderListView orders={data ?? []} />;
}
