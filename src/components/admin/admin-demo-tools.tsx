"use client";

import { useRef, useState } from "react";
import { Database, Download, RotateCcw, Upload, TriangleAlert } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAdminDataTools } from "@/hooks/use-admin-data-tools";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";

export interface AdminDemoToolsViewProps {
  isBusy: boolean;
  disabled: boolean;
  onExport: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
  onRestore: () => void;
}

type DemoDialog = "reset" | "restore" | null;

export function AdminDemoToolsView({
  isBusy,
  disabled,
  onExport,
  onImport,
  onReset,
  onRestore,
}: AdminDemoToolsViewProps) {
  const [dialog, setDialog] = useState<DemoDialog>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDisabled = disabled || isBusy;

  return (
    <Card className="border-waiting bg-waiting-bg">
      <CardContent className="p-5 sm:p-6">
        <CardTitle className="flex items-center gap-2 text-waiting-ink">
          <TriangleAlert aria-hidden="true" className="h-5 w-5" />
          Alat Demo
        </CardTitle>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-waiting-ink">
          ClairWash berjalan sepenuhnya di browser tanpa backend. Data berikut
          hanya simulasi. Ekspor JSON menyimpan seluruh data termasuk riwayat
          penimbangan. Impor dan reset akan mengganti data saat ini dan
          mengakhiri sesi admin.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isDisabled}
            onClick={onExport}
            className={buttonStyles("secondary")}
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Ekspor JSON
          </button>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => fileInputRef.current?.click()}
            className={buttonStyles("secondary")}
          >
            <Upload aria-hidden="true" className="h-4 w-4" />
            Impor JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            disabled={isDisabled}
            className="sr-only"
            aria-label="Berkas JSON untuk diimpor"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) {
                onImport(file);
              }
            }}
          />
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => setDialog("restore")}
            className={buttonStyles("secondary")}
          >
            <Database aria-hidden="true" className="h-4 w-4" />
            Isi Ulang Data Contoh
          </button>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => setDialog("reset")}
            className={`${buttonStyles("secondary")} border-rejected text-rejected hover:bg-rejected-bg`}
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Reset Demo Data
          </button>
        </div>
      </CardContent>

      <ConfirmDialog
        open={dialog === "reset"}
        title="Reset demo data?"
        description="Seluruh pesanan, pembayaran, penimbangan, dan pengaturan akan dikembalikan ke data awal. Sesi admin akan diakhiri."
        confirmLabel="Reset Data"
        showNote={false}
        isSubmitting={isBusy}
        onConfirm={() => {
          setDialog(null);
          onReset();
        }}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "restore"}
        title="Isi ulang data contoh?"
        description="Jika data demo belum lengkap, data contoh akan dibuat ulang. Data yang sudah lengkap tidak diubah."
        confirmLabel="Isi Ulang"
        showNote={false}
        isSubmitting={isBusy}
        onConfirm={() => {
          setDialog(null);
          onRestore();
        }}
        onClose={() => setDialog(null)}
      />
    </Card>
  );
}

export function AdminDemoTools() {
  const { user } = useSession();
  const { showToast } = useToast();
  const { isBusy, exportJson, importJson, resetDemoData, restoreSeedIfNeeded } =
    useAdminDataTools();
  const disabled = user?.role !== "admin";

  function handleExport() {
    const result = exportJson();

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast("Data berhasil diekspor sebagai JSON.", "success");
  }

  async function handleImport(file: File) {
    const result = await importJson(file);

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast("Data berhasil diimpor. Silakan masuk kembali.", "success");
  }

  async function handleReset() {
    const result = await resetDemoData();

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast("Data demo berhasil direset. Silakan masuk kembali.", "success");
  }

  async function handleRestore() {
    const result = await restoreSeedIfNeeded();

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast(result.value ? "Data contoh berhasil diisi ulang." : "Data sudah lengkap.", "success");
  }

  return (
    <AdminDemoToolsView
      isBusy={isBusy}
      disabled={disabled}
      onExport={handleExport}
      onImport={handleImport}
      onReset={handleReset}
      onRestore={handleRestore}
    />
  );
}
