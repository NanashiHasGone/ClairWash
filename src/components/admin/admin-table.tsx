import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export interface AdminTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  hideOnMobile?: boolean;
}

interface AdminDataTableProps<T> {
  columns: readonly AdminTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  emptyTitle: string;
  emptyDescription: string;
  caption: string;
}

export function AdminDataTable<T>({
  columns,
  rows,
  getRowId,
  emptyTitle,
  emptyDescription,
  caption,
}: AdminDataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const mobileColumns = columns.filter((column) => !column.hideOnMobile);

  return (
    <>
      <div className="hidden overflow-x-auto rounded-card border border-line-200 bg-white sm:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface-50 text-xs font-semibold text-body uppercase">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-4 py-3">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-200">
            {rows.map((row) => (
              <tr key={getRowId(row)} className="align-top">
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 text-navy-900">
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 sm:hidden">
        {rows.map((row) => (
          <div
            key={getRowId(row)}
            className="rounded-card border border-line-200 bg-white p-4"
          >
            <div className="text-sm font-semibold text-navy-900">
              {columns[0]?.render(row)}
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              {mobileColumns.slice(1).map((column) => (
                <div
                  key={column.key}
                  className="flex items-start justify-between gap-3"
                >
                  <dt className="shrink-0 text-body">{column.header}</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {column.render(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

export function AdminPagination({
  page,
  pageCount,
  total,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-body">
        {total} data ditemukan · Halaman {page} dari {pageCount}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={buttonStyles("secondary", "sm")}
        >
          Sebelumnya
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className={buttonStyles("secondary", "sm")}
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
