import {
  Check,
  CircleDot,
  Clock3,
  PackageCheck,
  Scale,
  Store,
  Truck,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";
import { isTerminalStatus, STATUS_LABELS } from "@/lib/constants/order-status";
import { formatDateTime } from "@/lib/utils/date";
import { buildOrderTimelineEvents } from "@/lib/utils/order-timeline";
import type {
  OrderAdjustment,
  OrderStatus,
  OrderStatusHistory,
} from "@/types/entities";

const statusIcons: Partial<Record<OrderStatus, LucideIcon>> = {
  pending_partner_confirmation: Clock3,
  confirmed: Check,
  awaiting_pickup: Truck,
  awaiting_customer_dropoff: Store,
  picked_up: Truck,
  received_at_partner: Store,
  awaiting_customer_approval: Clock3,
  washing: WashingMachine,
  drying: WashingMachine,
  ironing: WashingMachine,
  ready: PackageCheck,
  out_for_delivery: Truck,
  awaiting_customer_pickup: Store,
  completed: Check,
  rejected: CircleDot,
  cancelled: CircleDot,
};

interface OrderTimelineProps {
  history: OrderStatusHistory[];
  currentStatus: OrderStatus;
  adjustment?: OrderAdjustment | null;
}

export function OrderTimeline({
  history,
  currentStatus,
  adjustment = null,
}: OrderTimelineProps) {
  const isFinished = isTerminalStatus(currentStatus);
  const steps = buildOrderTimelineEvents(history, adjustment);

  if (steps.length === 0) {
    return (
      <p className="rounded-control border border-dashed border-line-200 p-4 text-sm text-body">
        Riwayat status belum tersedia.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-line-200 pl-6">
      {steps.map((step, index) => {
        const isCurrent = index === steps.length - 1;
        const isStatus = step.kind === "status";
        const Icon = isStatus ? (statusIcons[step.status] ?? CircleDot) : Scale;
        const isDone = isStatus && (isFinished || !isCurrent);

        return (
          <li key={step.id} className="relative">
            <span
              className={`absolute -left-[2.15rem] flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                isDone
                  ? "border-completed bg-completed text-white"
                  : isStatus
                    ? "border-primary-600 bg-primary-50 text-primary-600"
                    : "border-accent-500 bg-white text-accent-600"
              }`}
              aria-hidden="true"
            >
              <Icon className="h-4 w-4" />
            </span>
            <div
              className={`rounded-control p-3 ${
                isCurrent && !isFinished && isStatus
                  ? "bg-primary-50"
                  : isStatus
                    ? "bg-white"
                    : "bg-surface-50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-sm font-semibold ${
                    isCurrent && !isFinished && isStatus
                      ? "text-primary-700"
                      : "text-navy-900"
                  }`}
                >
                  {isStatus
                    ? STATUS_LABELS[step.status]
                    : step.label}
                </p>
                <time dateTime={step.createdAt} className="text-xs text-body">
                  {formatDateTime(step.createdAt)}
                </time>
              </div>
              {step.note ? (
                <p className="mt-2 text-sm leading-relaxed text-body">
                  {step.note}
                </p>
              ) : null}
              {isCurrent && !isFinished && isStatus ? (
                <p className="mt-2 text-xs text-primary-600">
                  Status terkini pesanan Anda.
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
