export interface AdminTableOptions<T> {
  search?: string;
  status?: string;
  searchableText: (row: T) => string;
  statusValue?: (row: T) => string;
  page?: number;
  pageSize?: number;
}

export interface AdminTableResult<T> {
  rows: T[];
  total: number;
  page: number;
  pageCount: number;
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase("id-ID");
}

export function filterAndPaginate<T>(
  rows: readonly T[],
  options: AdminTableOptions<T>,
): AdminTableResult<T> {
  const searchTerms = normalize(options.search ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const status = normalize(options.status ?? "");
  const filtered = rows.filter((row) => {
    if (status && normalize(options.statusValue?.(row) ?? "") !== status) {
      return false;
    }

    const text = normalize(options.searchableText(row));

    return searchTerms.every((term) => text.includes(term));
  });
  const requestedPage = Math.trunc(options.page ?? 1);
  const requestedPageSize = Math.trunc(options.pageSize ?? 8);
  const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
  const pageSize = Number.isFinite(requestedPageSize)
    ? Math.min(100, Math.max(1, requestedPageSize))
    : 8;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;

  return {
    rows: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page: currentPage,
    pageCount,
  };
}
