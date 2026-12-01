// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { AdminCustomerListView } from "./admin-customer-list";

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

describe("daftar pelanggan admin", () => {
  it("menampilkan jumlah pesanan dan mengaktifkan kembali pelanggan nonaktif", async () => {
    const data = await buildSeedData(seedTime);
    const customer = data.users.find((user) => user.role === "customer");

    expect(customer).toBeDefined();
    if (!customer) {
      return;
    }

    const onToggle = vi.fn();
    const inactive = { ...customer, status: "inactive" as const };

    render(
      <AdminCustomerListView
        rows={[{ user: inactive, orderCount: 2 }]}
        isSubmitting={false}
        onToggle={onToggle}
      />,
    );

    expect(
      screen.getAllByText(customer.fullName).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Nonaktif").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "Aktifkan" })[0]!);
    expect(onToggle).toHaveBeenCalledWith(customer.id, true);
  });
});
