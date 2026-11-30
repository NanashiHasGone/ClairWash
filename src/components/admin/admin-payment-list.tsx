"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Banknote, CircleDollarSign, Receipt, RotateCcw } from "lucide-react";
import {
  AdminDataTable,
  AdminPagination,
  type AdminTableColumn,
} from "@/components/admin/admin-table";
import { buttonStyles } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAdminMutations, useAdminPaymentOverview } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import {
  PAYMENT_KIND_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from "@/lib/constants/catalog";
import { filterAndPaginate } from "@/lib/utils/admin-table";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import type {
  AdminPaymentOverview,
  AdminPaymentRow,
} from "@/services/admin.service";

const columns = (
  onMarkPaid: (row: AdminPaymentRow) => void,
  isSubmitting: boolean,
): readonly AdminTableColumn<AdminPaymentRow>[] => [
  {
    key: "order",
    header: "Pesanan",
    render: (row) => (
      <Link
        href={`/admin/orders/${row.payment.orderId}`}
        className="font-semibold text-primary-600 hover:underline"
      >
        {row.orderCode}
      </Link>
    ),
  },
  {
    key: "customer",
    header: "Pelanggan",
    render: (row) => row.customerName,
  },
  {
    key: "partner",
    header: "Mitra",
    render: (row) => row.partnerName,
    hideOnMobile: true,
  },
  {
    key: "kind",
    header: "Jenis",
    render: (row) => PAYMENT_KIND_LABELS[row.payment.kind],
  },
  {
    key: "amount",
    header: "Nominal",
    render: (row) => formatRupiah(row.payment.amount),
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <StatusBadge tone={PAYMENT_STATUS_TONES[row.payment.status]}>
        {PAYMENT_STATUS_LABELS[row.payment.status]}
      </StatusBadge>
    ),
  },
  {
    key: "createdAt",
    header: "Waktu",
    render: (row) => formatDateTime(row.payment.createdAt),
    hideOnMobile: true,
  },
  {
    key: "action",
    header: "Aksi",
    render: (row) =>
      row.payment.status === "unpaid" && row.payment.kind !== "partial_refund" ? (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => onMarkPaid(row)}
          className={buttonStyles("secondary", "sm")}
        >
          Tandai Lunas
        </button>
      ) : (
        <span className="text-xs text-body">-</span>
      ),
  },
];

export interface AdminPaymentListViewProps {
  overview: AdminPaymentOverview;
  isSubmitting: boolean;
  onMarkPaid: (paymentId: string) => void;
}

export function AdminPaymentListView({
  overview,
  isSubmitting,
  onMarkPaid,
}: AdminPaymentListViewProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pendingRow, setPendingRow] = useState<AdminPaymentRow | null>(null);

  const view = useMemo(
    () =>
      filterAndPaginate(overview.rows, {
        search,
        status,
        page,
        pageSize: 8,
        searchableText: (row) =>
          `${row.orderCode} ${row.customerName} ${row.partnerName} ${row.payment.reference ?? ""}`,
        statusValue: (row) => PAYMENT_STATUS_LABELS[row.payment.status],
      }),
    [overview.rows, page, search, status],
  );

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Transaksi</h1>
        <p className="mt-2 text-sm text-body">
          Ringkasan pembayaran dan komisi. Komisi dihitung dari pesanan selesai.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Lunas" value={String(overview.paidCount)} icon={Banknote} tone="accent" />
        <StatCard label="Belum Dibayar" value={String(overview.unpaidCount)} icon={Receipt} tone="waiting" />
        <StatCard label="Dikembalikan" value={String(overview.refundedCount)} icon={RotateCcw} />
        <StatCard
          label="Total Komisi"
          value={formatRupiah(overview.commissionTotal)}
          icon={CircleDollarSign}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Cari transaksi</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari kode, pelanggan, atau referensi"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          />
        </label>
        <label className="block w-full sm:max-w-xs">
          <span className="sr-only">Filter status pembayaran</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          >
            <option value="">Semua status</option>
            {(Object.keys(PAYMENT_STATUS_LABELS) as (keyof typeof PAYMENT_STATUS_LABELS)[]).map(
              (key) => (
                <option key={key} value={PAYMENT_STATUS_LABELS[key]}>
                  {PAYMENT_STATUS_LABELS[key]}
                </option>
              ),
            )}
          </select>
        </label>
      </div>

      <AdminDataTable
        columns={columns((row) => setPendingRow(row), isSubmitting)}
        rows={view.rows}
        getRowId={(row) => row.payment.id}
        caption="Daftar transaksi ClairWash"
        emptyTitle={search || status ? "Transaksi tidak ditemukan" : "Belum ada transaksi"}
        emptyDescription={
          search || status
            ? "Coba kata kunci atau filter status lain."
            : "Pembayaran yang dicatat akan muncul di sini."
        }
      />

      <AdminPagination
        page={view.page}
        pageCount={view.pageCount}
        total={view.total}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={pendingRow !== null}
        title="Tandai pembayaran lunas?"
        description={`Pembayaran ${formatRupiah(pendingRow?.payment.amount ?? 0)} untuk pesanan ${pendingRow?.orderCode ?? ""} akan ditandai lunas secara manual.`}
        confirmLabel="Tandai Lunas"
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={() => {
          if (!pendingRow) {
            return;
          }
          onMarkPaid(pendingRow.payment.id);
          setPendingRow(null);
        }}
        onClose={() => setPendingRow(null)}
      />
    </section>
  );
}

export function AdminPaymentList() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminPaymentOverview(actorUserId);
  const mutations = useAdminMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat transaksi...</span>
        <LoadingSkeleton className="h-20 rounded-control" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </section>
    );
  }

  if (error || !data) {
    return (
      <QueryErrorState message={error ?? "Transaksi tidak tersedia."} onRetry={retry} />
    );
  }

  function handleMarkPaid(paymentId: string) {
    if (!actorUserId) {
      return;
    }

    startTransition(() => {
      const result = mutations.markPaymentPaid(actorUserId, paymentId);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast("Pembayaran berhasil ditandai lunas.", "success");
    });
  }

  return (
    <AdminPaymentListView
      overview={data}
      isSubmitting={isSubmitting}
      onMarkPaid={handleMarkPaid}
    />
  );
}
