"use client";

import { Scale } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { TextInput } from "@/components/ui/text-input";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import { formatWeightInput } from "@/lib/utils/number-input";
import type {
  OrderAction,
  WeightAdjustmentPreview,
} from "@/services/order.service";
import type { Order } from "@/types/entities";

interface WeightAdjustmentCardProps {
  order: Order;
  action: OrderAction;
  weightInput: string;
  preview: WeightAdjustmentPreview | null;
  error: string | null;
  isSubmitting: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function WeightAdjustmentCard({
  order,
  action,
  weightInput,
  preview,
  error,
  isSubmitting,
  onChange,
  onSubmit,
}: WeightAdjustmentCardProps) {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50">
            <Scale aria-hidden="true" className="h-5 w-5 text-primary-600" />
          </span>
          <div>
            <CardTitle>Catat Berat Timbangan</CardTitle>
            <p className="mt-1 text-sm leading-relaxed text-body">
              Timbang cucian {order.orderCode}, lalu catat berat aktual sebelum
              mencuci. Estimasi awal {formatWeightInput(order.estimatedWeightKg)} kg.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <TextInput
            label="Berat timbangan (kg)"
            name="actual-weight"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="3,9"
            value={weightInput}
            onChange={(event) => onChange(event.target.value)}
            hint="Boleh memakai koma atau titik, misalnya 4,5."
            disabled={isSubmitting}
          />

          <div className="rounded-control border border-line-200 bg-surface-50 p-4">
            <p className="text-xs font-semibold tracking-wide text-body uppercase">
              Pratinjau harga
            </p>
            {preview ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Berat tagihan</dt>
                  <dd className="font-medium text-navy-900">
                    {formatWeightInput(preview.billableWeightKg)} kg
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Total baru</dt>
                  <dd className="font-semibold text-navy-900">
                    {formatRupiah(preview.totalPrice)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-line-200 pt-2">
                  <dt className="text-body">Selisih</dt>
                  <dd className="font-semibold text-navy-900">
                    {formatSignedRupiah(preview.differenceAmount)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-body">
                Masukkan berat timbangan untuk melihat harga terbaru.
              </p>
            )}
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-rejected">
            {error}
          </p>
        ) : null}

        {preview ? (
          <p
            role="status"
            className={`mt-4 rounded-control px-4 py-3 text-sm font-medium ${
              preview.requiresApproval
                ? "bg-waiting-bg text-waiting-ink"
                : "bg-completed-bg text-completed-ink"
            }`}
          >
            {preview.requiresApproval
              ? "Menunggu persetujuan pelanggan setelah berat dicatat."
              : "Diterapkan otomatis. Pesanan dapat dilanjutkan."}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onSubmit}
          disabled={!preview || isSubmitting}
          className={`mt-5 ${buttonStyles("primary")} w-full sm:w-auto`}
        >
          {isSubmitting ? "Menyimpan berat..." : action.label}
        </button>
      </CardContent>
    </Card>
  );
}
