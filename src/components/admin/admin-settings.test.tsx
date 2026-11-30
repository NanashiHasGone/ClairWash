// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { AdminSettingsForm } from "./admin-settings";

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

describe("form pengaturan admin", () => {
  it("mengirim komisi persen dengan koma sebagai angka", async () => {
    const data = await buildSeedData(seedTime);
    const onSave = vi.fn();

    render(
      <AdminSettingsForm
        settings={data.settings}
        actorUserId="usr_admin"
        onSave={onSave}
        isSubmitting={false}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Tarif komisi/i), {
      target: { value: "12,5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Pengaturan" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0].commissionRate).toBe(12.5);
    expect(onSave.mock.calls[0]?.[0].platformName).toBe(
      data.settings.platformName,
    );
  });

  it("menolak komisi di atas 100 persen", async () => {
    const data = await buildSeedData(seedTime);
    const onSave = vi.fn();

    render(
      <AdminSettingsForm
        settings={data.settings}
        actorUserId="usr_admin"
        onSave={onSave}
        isSubmitting={false}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Tarif komisi/i), {
      target: { value: "101" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Pengaturan" }));

    await waitFor(() =>
      expect(
        screen.getByText("Komisi maksimal 100 persen."),
      ).toBeDefined(),
    );
    expect(onSave).not.toHaveBeenCalled();
  });
});
