"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function PrototypeBanner() {
  const [isVisible, setIsVisible] = useState(true);
  const { showToast } = useToast();

  if (!isVisible) {
    return null;
  }

  return (
    <div className="bg-navy-900 px-4 py-2 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3">
        <Info aria-hidden="true" className="h-4 w-4 shrink-0 text-accent-500" />
        <p className="text-center text-xs sm:text-sm">
          Mode prototype — seluruh mitra, alamat, dan transaksi adalah data
          contoh.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsVisible(false);
            showToast(
              "Mode prototype tetap aktif. Data hanya disimpan di browser ini.",
            );
          }}
          aria-label="Tutup pemberitahuan prototype"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
