// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminDemoToolsView } from "./admin-demo-tools";

afterEach(() => {
  cleanup();
});

function renderTools(onExport: () => void, onImport: (file: File) => void, onReset: () => void, onRestore: () => void) {
  render(
    <AdminDemoToolsView
      isBusy={false}
      disabled={false}
      onExport={onExport}
      onImport={onImport}
      onReset={onReset}
      onRestore={onRestore}
    />,
  );
}

describe("alat demo admin", () => {
  it("menjalankan ekspor, impor, reset, dan isi ulang lewat tombol yang tersedia", () => {
    const onExport = vi.fn();
    const onImport = vi.fn();
    const onReset = vi.fn();
    const onRestore = vi.fn();

    renderTools(onExport, onImport, onReset, onRestore);

    fireEvent.click(screen.getByRole("button", { name: /Ekspor JSON/i }));
    expect(onExport).toHaveBeenCalledTimes(1);

    const file = new File(["{}"], "clairwash.json", {
      type: "application/json",
    });
    fireEvent.change(screen.getByLabelText(/Berkas JSON/i), {
      target: { files: [file] },
    });
    expect(onImport).toHaveBeenCalledWith(file);

    fireEvent.click(screen.getByRole("button", { name: /Reset Demo Data/i }));
    const resetButtons = screen.getAllByRole("button", { name: "Reset Data" });
    fireEvent.click(resetButtons[resetButtons.length - 1]!);
    expect(onReset).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: /Isi Ulang Data Contoh/i }),
    );
    const restoreButtons = screen.getAllByRole("button", { name: "Isi Ulang" });
    fireEvent.click(restoreButtons[restoreButtons.length - 1]!);
    expect(onRestore).toHaveBeenCalledTimes(1);
  });
});
