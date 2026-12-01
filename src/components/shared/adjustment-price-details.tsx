import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import { formatWeightInput } from "@/lib/utils/number-input";
import type { Order, OrderAdjustment } from "@/types/entities";

interface AdjustmentPriceDetailsProps {
  order: Order;
  adjustment: OrderAdjustment | null;
}

export function AdjustmentPriceDetails({
  order,
  adjustment,
}: AdjustmentPriceDetailsProps) {
  if (!adjustment) {
    return null;
  }

  const hasPriceChange =
    adjustment.previousTotalPrice !== adjustment.adjustedTotalPrice;

  return (
    <div className="mt-5 border-t border-line-200 pt-5">
      <h3 className="text-sm font-semibold text-navy-900">
        Perkiraan Awal dan Hasil Timbangan
      </h3>
      <dl className="mt-3 space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-body">Berat perkiraan</dt>
          <dd className="text-right font-medium text-navy-900">
            {formatWeightInput(adjustment.estimatedWeightKg)} kg
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-body">Berat timbangan</dt>
          <dd className="text-right font-medium text-navy-900">
            {formatWeightInput(adjustment.actualWeightKg)} kg
          </dd>
        </div>
        {hasPriceChange ? (
          <>
            <div className="flex justify-between gap-3">
              <dt className="text-body">Total awal</dt>
              <dd className="text-right font-medium text-navy-900">
                {formatRupiah(adjustment.previousTotalPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-body">Total akhir</dt>
              <dd className="text-right font-semibold text-navy-900">
                {formatRupiah(adjustment.adjustedTotalPrice)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
              <dt className="font-semibold text-navy-900">Selisih</dt>
              <dd className="font-semibold text-navy-900">
                {formatSignedRupiah(adjustment.differenceAmount)}
              </dd>
            </div>
          </>
        ) : (
          <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
            <dt className="font-semibold text-navy-900">Total akhir</dt>
            <dd className="font-semibold text-navy-900">
              {formatRupiah(adjustment.adjustedTotalPrice)}
            </dd>
          </div>
        )}
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-body">
        Angka awal memakai estimasi {formatWeightInput(order.estimatedWeightKg)} kg. Angka akhir
        memakai berat timbangan mitra dengan tarif dan ongkir yang sama.
      </p>
    </div>
  );
}
