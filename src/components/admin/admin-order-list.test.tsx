// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { AdminOrderListView } from "./admin-order-list";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

beforeAll(() => {
  if (!globalThis.TextEncoder) {
    vi.stubGlobal("TextEncoder", TextEncoder);
  }
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
});

describe("daftar pesanan admin", () => {
  it("menyaring pesanan berdasarkan kata kunci dan mengubah halaman", async () => {
    const data = await buildSeedData(seedTime);
    const firstOrder = data.orders[0];

    expect(firstOrder).toBeDefined();
    if (!firstOrder) {
      return;
    }

    render(<AdminOrderListView orders={data.orders} />);

    expect(
      screen.getAllByRole("link", { name: firstOrder.orderCode }).length,
    ).toBeGreaterThan(0);

    fireEvent.change(screen.getByPlaceholderText(/Cari kode/i), {
      target: { value: firstOrder.orderCode },
    });

    expect(
      screen.getAllByRole("link", { name: firstOrder.orderCode }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: data.orders[1]?.orderCode ?? "none" }),
    ).toBeNull();

    fireEvent.change(screen.getByPlaceholderText(/Cari kode/i), {
      target: { value: "" },
    });

    const duplicated = [...data.orders, ...data.orders, ...data.orders];
    cleanup();
    render(<AdminOrderListView orders={duplicated} />);
    expect(screen.getByText(/Halaman 1 dari/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(screen.getByText(/Halaman 2 dari/)).toBeDefined();
  });
});
