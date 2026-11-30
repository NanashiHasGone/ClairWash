// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { AdminPartnerListView } from "./admin-partner-list";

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

describe("daftar mitra admin", () => {
  it("menampilkan pemilik dan meminta konfirmasi sebelum menonaktifkan", async () => {
    const data = await buildSeedData(seedTime);
    const partner = data.partners[0];

    expect(partner).toBeDefined();
    if (!partner) {
      return;
    }

    const owner = data.users.find((user) => user.id === partner.ownerId);
    const onToggle = vi.fn();

    render(
      <AdminPartnerListView
        rows={[
          {
            partner,
            ownerName: owner?.fullName ?? "-",
            ownerEmail: owner?.email ?? "-",
          },
        ]}
        isSubmitting={false}
        onToggle={onToggle}
      />,
    );

    expect(
      screen.getAllByText(partner.businessName).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(owner?.fullName ?? "-").length).toBeGreaterThan(0);

    const deactivateButtons = screen.getAllByRole("button", {
      name: "Nonaktifkan",
    });
    fireEvent.click(deactivateButtons[0]!);

    const confirmButtons = screen.getAllByRole("button", {
      name: "Nonaktifkan",
    });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);

    expect(onToggle).toHaveBeenCalledWith(partner.id, false);
  });
});
