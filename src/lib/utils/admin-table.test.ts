import { describe, expect, it } from "vitest";
import { filterAndPaginate } from "./admin-table";

const rows = [
  { code: "CW-00000001-0001", name: "Rani", status: "completed" },
  { code: "CW-00000001-0002", name: "Dimas", status: "washing" },
  { code: "CW-00000001-0003", name: "Sari", status: "completed" },
  { code: "CW-00000001-0004", name: "Rani", status: "cancelled" },
];

const baseOptions = {
  searchableText: (row: (typeof rows)[number]) => `${row.code} ${row.name}`,
  statusValue: (row: (typeof rows)[number]) => row.status,
};

describe("filterAndPaginate", () => {
  it("menyaring berdasarkan beberapa kata kunci", () => {
    const result = filterAndPaginate(rows, {
      ...baseOptions,
      search: "rani 0004",
    });

    expect(result.total).toBe(1);
    expect(result.rows[0]?.name).toBe("Rani");
  });

  it("menyaring berdasarkan status", () => {
    const result = filterAndPaginate(rows, {
      ...baseOptions,
      status: "COMPLETED",
    });

    expect(result.rows.map((row) => row.status)).toEqual([
      "completed",
      "completed",
    ]);
  });

  it("membatasi halaman dan mengembalikan halaman terakhir yang valid", () => {
    const first = filterAndPaginate(rows, { ...baseOptions, pageSize: 2 });
    const overflow = filterAndPaginate(rows, {
      ...baseOptions,
      pageSize: 2,
      page: 9,
    });

    expect(first.rows).toHaveLength(2);
    expect(first.pageCount).toBe(2);
    expect(overflow.page).toBe(2);
    expect(overflow.rows.map((row) => row.name)).toEqual(["Sari", "Rani"]);
  });

  it("mengembalikan satu halaman untuk hasil kosong", () => {
    const result = filterAndPaginate(rows, {
      ...baseOptions,
      search: "tidak ada",
    });

    expect(result.rows).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.page).toBe(1);
    expect(result.pageCount).toBe(1);
  });
});
