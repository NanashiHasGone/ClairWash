"use client";

import { Scale } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import { formatWeightInput } from "@/lib/utils/number-input";
import type { OrderAction } from "@/services/order.service";
import type { Order, OrderAdjustment } from "@/types/entities";

interface AdjustmentApprovalCardProps {
  order: Order;
  adjustment: OrderAdjustment;
  actions: OrderAction[];
  error: string | null;
  isSubmitting: boolean;
  onApprove: () => void;
  onReject: () => void;
}

const decisionMessages: Record<OrderAdjustment["decision"], string> = {
  menunggu: "Menunggu persetujuan Anda. Pencucian belum dimulai.",
  diterapkan_otomatis: "Penyesuaian diterapkan otomatis.",
  disetujui: "Penyesuaian disetujui. Pesanan dapat dilanjutkan.",
  ditolak: "Penyesuaian ditolak. Pesanan dibatalkan.",
};

export function AdjustmentApprovalCard({
  order,
  adjustment,
  actions,
  error,
  isSubmitting,
  onApprove,
  onReject,
}: AdjustmentApprovalCardProps) {
  const approveAction = actions.find((action) => action.kind === "service");
  const rejectAction = actions.find((action) => action.type === "cancel");
  const isPending = adjustment.decision === "menunggu";

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50">
            <Scale aria-hidden="true" className="h-5 w-5 text-primary-600" />
          </span>
          <div>
            <CardTitle>Penyesuaian Berat</CardTitle>
            <p className="mt-1 text-sm leading-relaxed text-body">
              Mitra mencatat berat timbangan untuk pesanan {order.orderCode}.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-control bg-surface-50 p-3">
            <dt className="text-xs text-body">Berat perkiraan</dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {formatWeightInput(adjustment.estimatedWeightKg)} kg
            </dd>
          </div>
          <div className="rounded-control bg-primary-50 p-3">
            <dt className="text-xs text-primary-700">Berat aktual</dt>
            <dd className="mt-1 font-semibold text-primary-700">
              {formatWeightInput(adjustment.actualWeightKg)} kg
            </dd>
          </div>
          <div className="rounded-control bg-surface-50 p-3">
            <dt className="text-xs text-body">Total lama</dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {formatRupiah(adjustment.previousTotalPrice)}
            </dd>
          </div>
          <div className="rounded-control bg-surface-50 p-3">
            <dt className="text-xs text-body">Total baru</dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {formatRupiah(adjustment.adjustedTotalPrice)}
            </dd>
          </div>
          <div className="rounded-control bg-surface-50 p-3 sm:col-span-2">
            <dt className="text-xs text-body">Selisih</dt>
            <dd className="mt-1 font-semibold text-navy-900">
              {formatSignedRupiah(adjustment.differenceAmount)}
            </dd>
          </div>
        </dl>

        <p
          role="status"
          className={`mt-4 rounded-control px-4 py-3 text-sm font-medium ${
            adjustment.decision === "ditolak"
              ? "bg-rejected-bg text-rejected-ink"
              : isPending
                ? "bg-waiting-bg text-waiting-ink"
                : "bg-completed-bg text-completed-ink"
          }`}
        >
          {decisionMessages[adjustment.decision]}
        </p>

        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-rejected">
            {error}
          </p>
        ) : null}

        {isPending && approveAction && rejectAction ? (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onApprove}
              disabled={isSubmitting}
              className={`${buttonStyles("primary")} flex-1`}
            >
              {isSubmitting ? "Memproses..." : approveAction.label}
            </button>
            <button
              type="button"
              onClick={onReject}
              disabled={isSubmitting}
              className={`${buttonStyles("secondary")} flex-1 text-danger-600`}
            >
              {rejectAction.label}
            </button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
