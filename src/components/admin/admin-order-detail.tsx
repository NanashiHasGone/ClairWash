"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, CircleAlert, Clock3 } from "lucide-react";
import { OrderTimeline } from "@/components/customer/order-timeline";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-table";
import { AdjustmentPriceDetails } from "@/components/shared/adjustment-price-details";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAdminOrderDetail } from "@/hooks/use-admin";
import { useOrderTransition } from "@/hooks/use-customer-orders";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import {
  ADJUSTMENT_DECISION_LABELS,
  ADJUSTMENT_RESULT_LABELS,
} from "@/lib/constants/adjustment-labels";
import {
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/constants/catalog";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { formatWeightInput } from "@/lib/utils/number-input";
import {
  getAllowedActions,
  type CustomerOrderDetail,
  type OrderAction,
} from "@/services/order.service";
import type { OrderAdjustment } from "@/types/entities";

const adjustmentColumns: readonly AdminTableColumn<OrderAdjustment>[] = [
  {
    key: "createdAt",
    header: "Waktu",
    render: (item) => formatDateTime(item.createdAt),
    hideOnMobile: true,
  },
  {
    key: "weights",
    header: "Berat (perkiraan → aktual)",
    render: (item) =>
      `${formatWeightInput(item.estimatedWeightKg)} → ${formatWeightInput(item.actualWeightKg)} kg`,
  },
  {
    key: "result",
    header: "Hasil",
    render: (item) => ADJUSTMENT_RESULT_LABELS[item.result],
  },
  {
    key: "difference",
    header: "Selisih",
    render: (item) => formatSignedRupiah(item.differenceAmount),
  },
  {
    key: "decision",
    header: "Keputusan",
    render: (item) => ADJUSTMENT_DECISION_LABELS[item.decision],
  },
];

export interface AdminOrderDetailViewProps {
  detail: CustomerOrderDetail;
  actions: readonly OrderAction[];
  isSubmitting: boolean;
  onConfirm: (action: OrderAction, note?: string) => void;
}

export function AdminOrderDetailView({
  detail,
  actions,
  isSubmitting,
  onConfirm,
}: AdminOrderDetailViewProps) {
  const [dialogAction, setDialogAction] = useState<OrderAction | null>(null);
  const { order, payments, adjustment, adjustments, history } = detail;
  const reason = order.rejectionReason ?? order.cancellationReason;
  const isAwaitingApproval = order.status === "awaiting_customer_approval";

  function confirmAction(note?: string) {
    if (!dialogAction) {
      return;
    }
    onConfirm(dialogAction, note);
    setDialogAction(null);
  }

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <Link
        href="/admin/orders"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Kembali ke Semua Pesanan
      </Link>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-body">
                {formatDateTime(order.createdAt)} WIB
              </p>
              <h1 className="mt-1 text-xl font-bold text-navy-900 sm:text-2xl">
                {order.orderCode}
              </h1>
            </div>
            <StatusBadge tone={STATUS_TONES[order.status]}>
              {STATUS_LABELS[order.status]}
            </StatusBadge>
          </div>

          {isAwaitingApproval ? (
            <p className="mt-5 flex items-start gap-2 rounded-control bg-waiting-bg px-4 py-3 text-sm font-medium text-waiting-ink">
              <Clock3 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              Menunggu persetujuan pelanggan atas berat timbangan mitra. Admin
              dapat membatalkan pesanan ini dengan alasan.
            </p>
          ) : null}

          {reason ? (
            <div className="mt-5 flex items-start gap-3 rounded-control border border-rejected bg-rejected-bg p-4 text-sm text-rejected-ink">
              <CircleAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  {order.rejectionReason ? "Pesanan ditolak" : "Pesanan dibatalkan"}
                </p>
                <p className="mt-1 leading-relaxed">{reason}</p>
              </div>
            </div>
          ) : null}

          {actions.length > 0 ? (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-navy-900">Aksi Admin</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {actions.map((action) => (
                  <button
                    key={action.type}
                    type="button"
                    onClick={() => setDialogAction(action)}
                    disabled={isSubmitting}
                    className={buttonStyles("secondary", "sm")}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Data Pesanan</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-body">Pelanggan</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.customerNameSnapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Mitra</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.partnerNameSnapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Layanan</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.serviceNameSnapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Metode pembayaran</dt>
                <dd className="text-right font-medium text-navy-900">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Status pembayaran</dt>
                <dd className="text-right font-medium text-navy-900">
                  {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
                <dt className="font-semibold text-navy-900">Total pesanan</dt>
                <dd className="font-bold text-navy-900">
                  {formatRupiah(order.totalPrice)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Komisi platform</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.commissionAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Pendapatan mitra</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.partnerNetAmount)}
                </dd>
              </div>
            </dl>
            <AdjustmentPriceDetails order={order} adjustment={adjustment} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Riwayat Status</CardTitle>
            <div className="mt-4">
              <OrderTimeline
                history={history}
                currentStatus={order.status}
                adjustment={adjustment}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Riwayat Penimbangan</CardTitle>
          <p className="mt-2 text-sm text-body">
            Setiap berat aktual yang dicatat mitra beserta keputusannya.
          </p>
          <div className="mt-4">
            <AdminDataTable
              columns={adjustmentColumns}
              rows={adjustments}
              getRowId={(item) => item.id}
              caption={`Riwayat penimbangan pesanan ${order.orderCode}`}
              emptyTitle="Belum ada penimbangan"
              emptyDescription="Berat aktual belum dicatat oleh mitra."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Pembayaran</CardTitle>
          <ul className="mt-4 divide-y divide-line-200">
            {payments.map((payment) => (
              <li key={payment.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-navy-900">
                      {PAYMENT_KIND_LABELS[payment.kind]}
                    </p>
                    <p className="mt-1 text-xs text-body">
                      {formatDateTime(payment.createdAt)}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-navy-900">
                      {formatRupiah(payment.amount)}
                    </p>
                    <p className="mt-1 text-xs text-body">
                      {PAYMENT_STATUS_LABELS[payment.status]}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={dialogAction !== null}
        title={dialogAction?.label ?? "Konfirmasi aksi"}
        description={`Batalkan pesanan ${order.orderCode}? Alasan wajib diisi dan akan tercatat di riwayat pesanan. ${
          order.paymentMethod === "digital_simulated"
            ? "Pembayaran digital akan dikembalikan secara simulasi."
            : ""
        }`}
        confirmLabel={dialogAction?.label ?? "Konfirmasi"}
        noteLabel="Alasan pembatalan"
        requiresNote={dialogAction?.requiresNote ?? false}
        isSubmitting={isSubmitting}
        onConfirm={confirmAction}
        onClose={() => setDialogAction(null)}
      />
    </section>
  );
}

export function AdminOrderDetail({ orderId }: { orderId: string }) {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminOrderDetail(
    orderId,
    actorUserId,
  );
  const transition = useOrderTransition();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();

  if (!isReady || isLoading) {
    return (
      <section className="space-y-4" role="status">
        <span className="sr-only">Memuat detail pesanan...</span>
        <LoadingSkeleton className="h-24 rounded-card" />
        <LoadingSkeleton className="h-72 rounded-card" />
      </section>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="Pesanan tidak ditemukan"
        description="Pesanan ini tidak tersedia atau sudah dihapus."
      >
        <Link href="/admin/orders" className={buttonStyles("primary")}>
          Kembali ke Semua Pesanan
        </Link>
      </EmptyState>
    );
  }

  const actions = getAllowedActions(data.order, "admin").filter(
    (action) => action.kind === "transition",
  );

  function confirmAction(action: OrderAction, note?: string) {
    if (!user || user.role !== "admin") {
      return;
    }

    startTransition(() => {
      const result = transition({
        orderId: data?.order.id ?? orderId,
        to: action.to,
        actor: "admin",
        userId: user.id,
        note,
      });

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        `Pesanan ${data?.order.orderCode ?? orderId} berhasil dibatalkan. Alasan tercatat di riwayat.`,
        "success",
      );
    });
  }

  return (
    <AdminOrderDetailView
      detail={data}
      actions={actions}
      isSubmitting={isSubmitting}
      onConfirm={confirmAction}
    />
  );
}
