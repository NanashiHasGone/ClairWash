"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AdminDataTable,
  AdminPagination,
  type AdminTableColumn,
} from "@/components/admin/admin-table";
import { buttonStyles } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAdminCustomers, useAdminMutations } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { filterAndPaginate } from "@/lib/utils/admin-table";
import { formatDateTime } from "@/lib/utils/date";
import type { AdminCustomerRow } from "@/services/admin.service";

const columns = (
  onToggle: (row: AdminCustomerRow) => void,
  isSubmitting: boolean,
): readonly AdminTableColumn<AdminCustomerRow>[] => [
  {
    key: "name",
    header: "Pelanggan",
    render: (row) => (
      <div>
        <p className="font-semibold text-navy-900">{row.user.fullName}</p>
        <p className="mt-0.5 text-xs text-body">{row.user.email}</p>
      </div>
    ),
  },
  {
    key: "phone",
    header: "Telepon",
    render: (row) => row.user.phone,
  },
  {
    key: "orders",
    header: "Pesanan",
    render: (row) => String(row.orderCount),
  },
  {
    key: "createdAt",
    header: "Bergabung",
    render: (row) => formatDateTime(row.user.createdAt),
    hideOnMobile: true,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <StatusBadge tone={row.user.status === "active" ? "confirmed" : "rejected"}>
        {row.user.status === "active" ? "Aktif" : "Nonaktif"}
      </StatusBadge>
    ),
  },
  {
    key: "action",
    header: "Aksi",
    render: (row) => (
      <button
        type="button"
        disabled={isSubmitting}
        onClick={() => onToggle(row)}
        className={buttonStyles("secondary", "sm")}
      >
        {row.user.status === "active" ? "Nonaktifkan" : "Aktifkan"}
      </button>
    ),
  },
];

export interface AdminCustomerListViewProps {
  rows: readonly AdminCustomerRow[];
  isSubmitting: boolean;
  onToggle: (userId: string, isActive: boolean) => void;
}

export function AdminCustomerListView({
  rows,
  isSubmitting,
  onToggle,
}: AdminCustomerListViewProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pendingRow, setPendingRow] = useState<AdminCustomerRow | null>(null);

  const view = useMemo(
    () =>
      filterAndPaginate(rows, {
        search,
        status,
        page,
        pageSize: 8,
        searchableText: (row) =>
          `${row.user.fullName} ${row.user.email} ${row.user.phone}`,
        statusValue: (row) => (row.user.status === "active" ? "Aktif" : "Nonaktif"),
      }),
    [page, rows, search, status],
  );

  function requestToggle(row: AdminCustomerRow) {
    if (row.user.status === "active") {
      setPendingRow(row);
      return;
    }

    onToggle(row.user.id, true);
  }

  function confirmToggle() {
    if (!pendingRow) {
      return;
    }

    onToggle(pendingRow.user.id, false);
    setPendingRow(null);
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
          Data Pelanggan
        </h1>
        <p className="mt-2 text-sm text-body">
          Akun pelanggan nonaktif tidak dapat masuk. Riwayat pesanan tetap tersimpan.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Cari pelanggan</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama, email, atau telepon"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          />
        </label>
        <label className="block w-full sm:max-w-xs">
          <span className="sr-only">Filter status pelanggan</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          >
            <option value="">Semua status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </label>
      </div>

      <AdminDataTable
        columns={columns(requestToggle, isSubmitting)}
        rows={view.rows}
        getRowId={(row) => row.user.id}
        caption="Daftar pelanggan ClairWash"
        emptyTitle={search || status ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
        emptyDescription={
          search || status
            ? "Coba kata kunci atau filter status lain."
            : "Pelanggan yang mendaftar akan muncul di sini."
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
        title="Nonaktifkan pelanggan?"
        description={`Akun ${pendingRow?.user.fullName ?? ""} tidak dapat masuk sampai diaktifkan kembali. Pesanan yang sudah dibuat tetap tersimpan.`}
        confirmLabel="Nonaktifkan"
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={confirmToggle}
        onClose={() => setPendingRow(null)}
      />
    </section>
  );
}

export function AdminCustomerList() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminCustomers(actorUserId);
  const mutations = useAdminMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat data pelanggan...</span>
        <LoadingSkeleton className="h-16 rounded-control" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </section>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  function handleToggle(userId: string, isActive: boolean) {
    if (!actorUserId) {
      return;
    }

    startTransition(() => {
      const result = mutations.setUserActive(actorUserId, userId, isActive);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        isActive
          ? "Pelanggan berhasil diaktifkan."
          : "Pelanggan berhasil dinonaktifkan.",
        "success",
      );
    });
  }

  return (
    <AdminCustomerListView
      rows={data ?? []}
      isSubmitting={isSubmitting}
      onToggle={handleToggle}
    />
  );
}
