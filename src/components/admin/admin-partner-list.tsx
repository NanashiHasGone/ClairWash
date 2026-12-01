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
import { useAdminMutations, useAdminPartners } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { formatRupiah } from "@/lib/utils/currency";
import { filterAndPaginate } from "@/lib/utils/admin-table";
import type { AdminPartnerRow } from "@/services/admin.service";

const columns = (
  onToggle: (row: AdminPartnerRow) => void,
  isSubmitting: boolean,
): readonly AdminTableColumn<AdminPartnerRow>[] => [
  {
    key: "business",
    header: "Mitra",
    render: (row) => (
      <div>
        <p className="font-semibold text-navy-900">
          {row.partner.businessName}
        </p>
        <p className="mt-0.5 text-xs text-body">{row.partner.area}</p>
      </div>
    ),
  },
  {
    key: "owner",
    header: "Pemilik",
    render: (row) => (
      <div>
        <p className="text-navy-900">{row.ownerName}</p>
        <p className="mt-0.5 text-xs text-body">{row.ownerEmail}</p>
      </div>
    ),
  },
  {
    key: "phone",
    header: "Telepon",
    render: (row) => row.partner.phone,
    hideOnMobile: true,
  },
  {
    key: "deliveryFee",
    header: "Ongkir",
    render: (row) => formatRupiah(row.partner.deliveryFee),
    hideOnMobile: true,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <StatusBadge tone={row.partner.isActive ? "confirmed" : "rejected"}>
        {row.partner.isActive ? "Aktif" : "Nonaktif"}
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
        {row.partner.isActive ? "Nonaktifkan" : "Aktifkan"}
      </button>
    ),
  },
];

export interface AdminPartnerListViewProps {
  rows: readonly AdminPartnerRow[];
  isSubmitting: boolean;
  onToggle: (partnerId: string, isActive: boolean) => void;
}

export function AdminPartnerListView({
  rows,
  isSubmitting,
  onToggle,
}: AdminPartnerListViewProps) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pendingRow, setPendingRow] = useState<AdminPartnerRow | null>(null);

  const view = useMemo(
    () =>
      filterAndPaginate(rows, {
        search,
        status,
        page,
        pageSize: 8,
        searchableText: (row) =>
          `${row.partner.businessName} ${row.partner.area} ${row.ownerName} ${row.ownerEmail}`,
        statusValue: (row) => (row.partner.isActive ? "Aktif" : "Nonaktif"),
      }),
    [page, rows, search, status],
  );

  function requestToggle(row: AdminPartnerRow) {
    if (row.partner.isActive) {
      setPendingRow(row);
      return;
    }

    onToggle(row.partner.id, true);
  }

  function confirmToggle() {
    if (!pendingRow) {
      return;
    }

    onToggle(pendingRow.partner.id, false);
    setPendingRow(null);
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
          Data Mitra
        </h1>
        <p className="mt-2 text-sm text-body">
          Mitra nonaktif tidak muncul di katalog dan tidak menerima pesanan baru.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative block w-full sm:max-w-xs">
          <span className="sr-only">Cari mitra</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari nama mitra atau pemilik"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          />
        </label>
        <label className="block w-full sm:max-w-xs">
          <span className="sr-only">Filter status mitra</span>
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
        getRowId={(row) => row.partner.id}
        caption="Daftar mitra ClairWash"
        emptyTitle={search || status ? "Mitra tidak ditemukan" : "Belum ada mitra"}
        emptyDescription={
          search || status
            ? "Coba kata kunci atau filter status lain."
            : "Mitra yang terdaftar akan muncul di sini."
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
        title="Nonaktifkan mitra?"
        description={`Mitra ${pendingRow?.partner.businessName ?? ""} akan disembunyikan dari katalog. Pesanan yang sedang berjalan tetap dapat diselesaikan.`}
        confirmLabel="Nonaktifkan"
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={confirmToggle}
        onClose={() => setPendingRow(null)}
      />
    </section>
  );
}

export function AdminPartnerList() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminPartners(actorUserId);
  const mutations = useAdminMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat data mitra...</span>
        <LoadingSkeleton className="h-16 rounded-control" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </section>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  function handleToggle(partnerId: string, isActive: boolean) {
    if (!actorUserId) {
      return;
    }

    startTransition(() => {
      const result = mutations.setPartnerActive(actorUserId, partnerId, isActive);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        isActive ? "Mitra berhasil diaktifkan." : "Mitra berhasil dinonaktifkan.",
        "success",
      );
    });
  }

  return (
    <AdminPartnerListView
      rows={data ?? []}
      isSubmitting={isSubmitting}
      onToggle={handleToggle}
    />
  );
}
