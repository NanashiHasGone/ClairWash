import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Star, Store, Truck } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { FULFILLMENT_METHOD_LABELS } from "@/lib/constants/catalog";
import { formatRupiah } from "@/lib/utils/currency";
import type { PartnerSummary } from "@/services/partner.service";

export function PartnerCard({
  partner,
  priority = false,
}: {
  partner: PartnerSummary;
  priority?: boolean;
}) {
  const rating = partner.ratingDummy.toFixed(1).replace(".", ",");

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative aspect-video w-full overflow-hidden bg-primary-50">
        <Image
          src={partner.imageUrl}
          alt={`Ilustrasi ${partner.businessName}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
          priority={priority}
        />
        <span className="absolute left-3 top-3">
          <StatusBadge tone={partner.isOpen ? "confirmed" : "waiting"}>
            {partner.isOpen ? "Buka" : "Tutup"}
          </StatusBadge>
        </span>
      </div>
      <CardContent className="flex flex-1 flex-col">
        <h3 className="text-lg font-semibold text-navy-900">
          {partner.businessName}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-body">
          <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
          {partner.area}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-body">
          <Star aria-hidden="true" className="h-4 w-4 shrink-0 text-waiting" />
          {rating} · <span className="text-xs">Contoh</span>
        </p>
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-body">
          {partner.description}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {partner.fulfillmentMethods.map((method) => (
            <span
              key={method}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-50 px-2.5 py-1 text-xs font-medium text-navy-900"
            >
              {method === "pickup_delivery" ? (
                <Truck aria-hidden="true" className="h-3.5 w-3.5 text-primary-600" />
              ) : (
                <Store aria-hidden="true" className="h-3.5 w-3.5 text-primary-600" />
              )}
              {FULFILLMENT_METHOD_LABELS[method]}
            </span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-200 pt-4">
          <div>
            <p className="text-xs text-body">Harga mulai</p>
            <p className="text-sm font-semibold text-navy-900">
              {formatRupiah(partner.startingPricePerKg)}/kg
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-xs text-body">
              <Clock aria-hidden="true" className="h-3.5 w-3.5" />
              Estimasi
            </p>
            <p className="text-sm font-semibold text-navy-900">
              ±{partner.longestEstimatedHours} jam
            </p>
          </div>
        </div>
        <div className="mt-5">
          <Link
            href={`/laundry/${partner.id}`}
            className={`${buttonStyles("primary")} w-full`}
          >
            Lihat Detail
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
