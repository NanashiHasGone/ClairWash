import Link from "next/link";
import { ArrowRight, CalendarDays, Package, Store } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  FULFILLMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
} from "@/lib/constants/catalog";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatDateTime } from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import type { Order } from "@/types/entities";

export function OrderCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/customer/orders/${order.id}`}
      aria-label={`Lihat detail pesanan ${order.orderCode}`}
      className="block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
    >
      <Card className="h-full transition-colors duration-150 hover:border-primary-600 hover:bg-primary-50/40">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-body uppercase">
              {order.orderCode}
            </p>
            <h3 className="mt-1 truncate text-base font-semibold text-navy-900">
              {order.serviceNameSnapshot}
            </h3>
            <p className="mt-1 text-xs text-body">
              {SERVICE_TYPE_LABELS[order.serviceTypeSnapshot]}
            </p>
          </div>
          <StatusBadge tone={STATUS_TONES[order.status]}>
            {STATUS_LABELS[order.status]}
          </StatusBadge>
        </div>

        <dl className="space-y-2 border-t border-line-200 px-5 py-4 text-sm">
          <div className="flex items-center gap-2 text-body">
            <Store aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
            <span className="truncate">{order.partnerNameSnapshot}</span>
          </div>
          <div className="flex items-center gap-2 text-body">
            <Package aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
            <span>{FULFILLMENT_METHOD_LABELS[order.fulfillmentMethod]}</span>
          </div>
          <div className="flex items-center gap-2 text-body">
            <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-primary-600" />
            <span>{formatDateTime(order.createdAt)}</span>
          </div>
        </dl>

        <div className="flex items-center justify-between gap-3 border-t border-line-200 px-5 py-4">
          <div>
            <p className="text-xs text-body">Total pesanan</p>
            <p className="text-lg font-bold text-navy-900">
              {formatRupiah(order.totalPrice)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600">
            Lihat Detail
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </span>
        </div>
      </Card>
    </Link>
  );
}
