"use client";

import { Banknote, RotateCcw } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { formatRupiah } from "@/lib/utils/currency";
import type { Order, Payment } from "@/types/entities";

interface AdjustmentPaymentCardProps {
  order: Order;
  topUp: Payment | null;
  partialRefund: Payment | null;
  canPay: boolean;
  error: string | null;
  isSubmitting: boolean;
  onPay?: () => void;
}

export function AdjustmentPaymentCard({
  order,
  topUp,
  partialRefund,
  canPay,
  error,
  isSubmitting,
  onPay,
}: AdjustmentPaymentCardProps) {
  if (!topUp && !partialRefund) {
    return null;
  }

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <CardTitle>Pembayaran Penyesuaian</CardTitle>
        <div className="mt-4 space-y-4">
          {topUp ? (
            <div className="rounded-control border border-waiting bg-waiting-bg p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-waiting-ink">
                <Banknote aria-hidden="true" className="h-4 w-4 shrink-0" />
                Kekurangan {formatRupiah(topUp.amount)}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-body">
                Total pesanan {order.orderCode} bertambah setelah penimbangan.
              </p>
              {canPay && onPay ? (
                <button
                  type="button"
                  onClick={onPay}
                  disabled={isSubmitting}
                  className={`mt-4 ${buttonStyles("primary")} w-full sm:w-auto`}
                >
                  {isSubmitting ? "Memproses..." : "Bayar Kekurangan"}
                </button>
              ) : (
                <p className="mt-2 text-sm text-body">
                  Menunggu pembayaran pelanggan.
                </p>
              )}
            </div>
          ) : null}

          {partialRefund ? (
            <div className="rounded-control bg-refunded-bg p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-refunded-ink">
                <RotateCcw aria-hidden="true" className="h-4 w-4 shrink-0" />
                Pengembalian sebagian {formatRupiah(partialRefund.amount)}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-body">
                Kelebihan pembayaran dikembalikan secara simulasi dan tercatat
                sebagai transaksi baru.
              </p>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm font-medium text-rejected">
              {error}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
