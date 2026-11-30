"use client";

import { useMemo, useState } from "react";
import { Calculator, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GARMENT_WEIGHTS } from "@/lib/constants/garment-weights";
import { formatWeightInput } from "@/lib/utils/number-input";
import { estimateWeightFromItems } from "@/services/pricing.service";

interface WeightEstimatorProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (weightInput: string) => void;
}

export function WeightEstimator({
  isOpen,
  onOpenChange,
  onApply,
}: WeightEstimatorProps) {
  const [counts, setCounts] = useState<Record<string, string>>({});

  const estimatedKg = useMemo(() => {
    const numericCounts: Record<string, unknown> = {};

    for (const [id, raw] of Object.entries(counts)) {
      numericCounts[id] = Number(raw);
    }

    return estimateWeightFromItems(numericCounts);
  }, [counts]);

  function updateCount(id: string, raw: string): void {
    setCounts((current) => ({ ...current, [id]: raw }));
  }

  function applyEstimate(): void {
    onApply(formatWeightInput(estimatedKg));
    onOpenChange(false);
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="weight-estimator-panel"
        onClick={() => onOpenChange(!isOpen)}
        className="inline-flex min-h-9 items-center gap-2 rounded-control px-1 text-xs font-semibold text-primary-600 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        <Calculator aria-hidden="true" className="h-4 w-4" />
        Hitung dari jumlah pakaian
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen ? (
        <div
          id="weight-estimator-panel"
          role="region"
          aria-label="Kalkulator estimasi berat dari jumlah pakaian"
          className="mt-3 rounded-control border border-line-200 bg-primary-50/40 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-navy-900">
                Perkirakan berat cucian
              </p>
              <p className="mt-1 text-xs text-body">
                Masukkan jumlah pakaian sesuai jenisnya.
              </p>
            </div>
            <button
              type="button"
              aria-label="Tutup kalkulator"
              onClick={() => onOpenChange(false)}
              className="rounded-control p-1 text-body hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {GARMENT_WEIGHTS.map((garment) => (
              <label
                key={garment.id}
                className="flex items-center justify-between gap-3 rounded-control border border-line-200 bg-white px-3 py-2 text-sm"
              >
                <span className="text-body">{garment.label}</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  aria-label={`Jumlah ${garment.label}`}
                  value={counts[garment.id] ?? ""}
                  onChange={(event) =>
                    updateCount(garment.id, event.target.value)
                  }
                  className="h-10 w-20 rounded-control border border-line-200 px-2 text-right text-sm text-navy-900 outline-none focus-visible:border-primary-600"
                />
              </label>
            ))}
          </div>

          <p className="mt-4 text-sm text-navy-900">
            Estimasi:{" "}
            <strong className="font-semibold">
              {formatWeightInput(estimatedKg)} kg
            </strong>
          </p>
          <p className="mt-1 text-xs text-body">
            Ini hanya perkiraan. Berat akhir mengikuti timbangan mitra.
          </p>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={estimatedKg <= 0}
              onClick={applyEstimate}
            >
              Gunakan hasil ini
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
