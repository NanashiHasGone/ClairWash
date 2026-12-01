import Link from "next/link";
import { ChevronRight, Clock3, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  FULFILLMENT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants/catalog";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatDateTime } from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import type { Order } from "@/types/entities";

export function PartnerOrderCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/partner/orders/${order.id}`}
      className="block rounded-card border border-line-200 bg-white p-4 transition-colors hover:border-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-navy-900">{order.orderCode}</p>
          <p className="mt-1 text-xs text-body">
            {formatDateTime(order.createdAt)} WIB
          </p>
        </div>
        <StatusBadge tone={STATUS_TONES[order.status]}>
          {STATUS_LABELS[order.status]}
        </StatusBadge>
      </div>
      <dl className="mt-4 grid gap-2 text-xs text-body sm:grid-cols-2">
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Pelanggan</dt>
          <dd className="truncate">{order.customerNameSnapshot}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Layanan</dt>
          <dd className="truncate">{order.serviceNameSnapshot}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Penyerahan</dt>
          <dd className="truncate">
            {FULFILLMENT_METHOD_LABELS[order.fulfillmentMethod]}
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Pembayaran</dt>
          <dd className="truncate">
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </dd>
        </div>
      </dl>
      {order.status === "awaiting_customer_approval" ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-waiting-ink">
          <Clock3 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          Menunggu persetujuan pelanggan
        </p>
      ) : null}
      <p className="mt-3 flex items-start gap-1.5 text-xs text-body">
        <MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span className="line-clamp-2">
          {order.pickupAddress?.fullAddress ?? "Alamat tidak tersedia."}
        </span>
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-200 pt-3">
        <span className="text-sm font-bold text-navy-900">
          {formatRupiah(order.totalPrice)}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600">
          Lihat detail
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
