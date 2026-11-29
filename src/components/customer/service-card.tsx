import Link from "next/link";
import { Clock, PackageMinus } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { SERVICE_TYPE_LABELS } from "@/lib/constants/catalog";
import { formatRupiah } from "@/lib/utils/currency";
import type { LaundryService } from "@/types/entities";

export function ServiceCard({
  service,
  partnerId,
  partnerName,
  disabled,
}: {
  service: LaundryService;
  partnerId: string;
  partnerName: string;
  disabled: boolean;
}) {
  const params = new URLSearchParams({ partner: partnerId, service: service.id });

  return (
    <Card>
      <CardContent>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{service.name}</CardTitle>
            <p className="mt-1 text-sm text-body">{service.description}</p>
          </div>
          <StatusBadge tone="confirmed">
            {SERVICE_TYPE_LABELS[service.type]}
          </StatusBadge>
        </div>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-body">Harga per kg</dt>
            <dd className="font-semibold text-navy-900">
              {formatRupiah(service.pricePerKg)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-body">
              <PackageMinus aria-hidden="true" className="h-3.5 w-3.5" />
              Minimum tagihan
            </dt>
            <dd className="font-semibold text-navy-900">
              {service.minimumChargeKg} kg
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-xs text-body">
              <Clock aria-hidden="true" className="h-3.5 w-3.5" />
              Estimasi
            </dt>
            <dd className="font-semibold text-navy-900">
              {service.estimatedHours} jam
            </dd>
          </div>
        </dl>
        <div className="mt-5">
          {disabled ? (
            <p className="text-sm text-body">
              Layanan tidak dapat dipesan karena mitra sedang tutup.
            </p>
          ) : (
            <Link
              href={`/customer/checkout?${params.toString()}`}
              className={`${buttonStyles("primary")} w-full`}
              aria-label={`Pilih ${service.name} dari ${partnerName}`}
            >
              Pilih Layanan
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
