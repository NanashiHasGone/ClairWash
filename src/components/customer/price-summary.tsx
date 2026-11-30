import { Calculator, Truck } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { FULFILLMENT_METHOD_LABELS } from "@/lib/constants/catalog";
import { formatRupiah } from "@/lib/utils/currency";
import { parseWeightInput } from "@/lib/utils/number-input";
import { calculatePrice } from "@/services/pricing.service";
import type {
  FulfillmentMethod,
  LaundryService,
  Partner,
} from "@/types/entities";

interface PriceSummaryProps {
  service: LaundryService | undefined;
  partner: Partner | undefined;
  weightInput: string;
  fulfillmentMethod: FulfillmentMethod;
  commissionRate: number;
}

function buildSummary({
  service,
  partner,
  weightInput,
  fulfillmentMethod,
  commissionRate,
}: PriceSummaryProps) {
  if (!service || !partner) {
    return null;
  }

  const estimatedWeightKg = parseWeightInput(weightInput);

  if (estimatedWeightKg === null) {
    return null;
  }

  return calculatePrice({
    pricePerKg: service.pricePerKg,
    minimumChargeKg: service.minimumChargeKg,
    estimatedWeightKg,
    fulfillmentMethod,
    deliveryFee: partner.deliveryFee,
    commissionRate,
  });
}

export function PriceSummary(props: PriceSummaryProps) {
  const { service, partner, fulfillmentMethod } = props;
  const summary = buildSummary(props);

  if (!service || !partner) {
    return (
      <Card>
        <CardContent>
          <CardTitle>Ringkasan harga</CardTitle>
          <p className="mt-3 text-sm text-body">
            Pilih layanan dan isi estimasi berat untuk melihat rincian harga.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!summary) {
    return (
      <Card>
        <CardContent>
          <CardTitle>Ringkasan harga</CardTitle>
          <p className="mt-3 text-sm text-body">
            Masukkan berat estimasi berupa angka, misalnya 3,4 kg.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <CardTitle>Ringkasan harga</CardTitle>
        <p className="mt-1 text-xs text-body">
          {service.name} · {FULFILLMENT_METHOD_LABELS[fulfillmentMethod]}
        </p>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-body">
              <Calculator aria-hidden="true" className="h-4 w-4" />
              Berat tagihan
            </dt>
            <dd className="font-medium text-navy-900">
              {summary.billableWeightKg} kg
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-body">Subtotal cucian</dt>
            <dd className="font-medium text-navy-900">
              {formatRupiah(summary.laundrySubtotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-body">
              <Truck aria-hidden="true" className="h-4 w-4" />
              Ongkir
            </dt>
            <dd className="font-medium text-navy-900">
              {formatRupiah(summary.deliveryFee)}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line-200 pt-4">
          <span className="text-sm font-semibold text-navy-900">Total</span>
          <span className="text-xl font-bold text-primary-600">
            {formatRupiah(summary.totalPrice)}
          </span>
        </div>
        <p className="mt-3 text-xs text-body">
          Harga dihitung ulang oleh sistem saat pesanan dibuat. Harga akhir
          mengikuti berat timbangan mitra pada saat cucian diterima.
        </p>
      </CardContent>
    </Card>
  );
}

export function CompactPriceSummary(props: PriceSummaryProps) {
  const summary = buildSummary(props);

  return (
    <div className="flex items-center justify-between gap-3 rounded-control border border-line-200 bg-white px-4 py-3 lg:hidden">
      <div>
        <p className="text-xs text-body">Total pesanan</p>
        <p className="text-lg font-bold text-primary-600">
          {summary ? formatRupiah(summary.totalPrice) : "Rp0"}
        </p>
      </div>
      <span className="text-xs text-body">
        {summary ? `Berat tagihan ${summary.billableWeightKg} kg` : "Lengkapi berat"}
      </span>
    </div>
  );
}
