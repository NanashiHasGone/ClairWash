"use client";

import Link from "next/link";
import { useTransition, useState } from "react";
import { CircleAlert, Store } from "lucide-react";
import { OrderTimeline } from "@/components/customer/order-timeline";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  useCustomerOrderDetail,
  useOrderTransition,
} from "@/hooks/use-customer-orders";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import {
  FULFILLMENT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/constants/catalog";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatDateTime } from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import { useWeightAdjustment } from "@/hooks/use-weight-adjustment";
import { AdjustmentApprovalCard } from "@/components/customer/adjustment-approval-card";
import { AdjustmentPaymentCard } from "@/components/shared/adjustment-payment-card";
import { AdjustmentPriceDetails } from "@/components/shared/adjustment-price-details";
import type { OrderAction } from "@/services/order.service";
import { selectAdjustmentPayments } from "@/services/payment.service";

export function CustomerOrderDetail({ orderId }: { orderId: string }) {
  const { user, isReady } = useSession();
  const { data: detail, isLoading, error, retry } = useCustomerOrderDetail(
    orderId,
    user?.id ?? null,
  );
  const transition = useOrderTransition();
  const { actions: getActions, approve, reject, payShortfall } =
    useWeightAdjustment();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();
  const [dialogAction, setDialogAction] = useState<OrderAction | null>(null);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [adjustmentError, setAdjustmentError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  if (!isReady || isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat detail pesanan...</span>
        <LoadingSkeleton className="h-9 w-1/2" />
        <LoadingSkeleton className="mt-6 h-64 w-full" />
        <LoadingSkeleton className="mt-6 h-80 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk melihat pesanan"
          description="Silakan masuk sebagai pelanggan untuk membuka detail pesanan Anda."
        >
          <Link
            href={`/login?next=/customer/orders/${encodeURIComponent(orderId)}`}
            className={buttonStyles("primary")}
          >
            Masuk
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <QueryErrorState message={error} onRetry={retry} />
      </section>
    );
  }

  if (!detail) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Pesanan tidak ditemukan"
          description="Pesanan ini tidak ada atau bukan milik akun Anda."
          icon={CircleAlert}
        >
          <Link href="/customer/orders" className={buttonStyles("primary")}>
            Lihat Pesanan Saya
          </Link>
        </EmptyState>
      </section>
    );
  }

  const { order, payment, payments, adjustment, history, partner } = detail;
  const allActions = getActions(order, "customer");
  const actions = allActions.filter((action) => action.kind === "transition");
  const { topUp, partialRefund } = selectAdjustmentPayments(payments);
  const reason = order.rejectionReason ?? order.cancellationReason;
  const willRefund =
    dialogAction?.type === "cancel" &&
    order.paymentMethod === "digital_simulated" &&
    payment?.status === "paid";

  function confirmAction(note?: string) {
    if (!dialogAction || !user) {
      return;
    }

    const action = dialogAction;

    startTransition(() => {
      const result = transition({
        orderId: order.id,
        to: action.to,
        actor: "customer",
        userId: user.id,
        note,
      });

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        action.type === "cancel"
          ? `Pesanan ${order.orderCode} berhasil dibatalkan.`
          : `Pesanan ${order.orderCode} dikonfirmasi diterima. Terima kasih!`,
        "success",
      );
      setDialogAction(null);
    });
  }

  function handleApprove() {
    if (!user || !adjustment) {
      return;
    }

    startTransition(() => {
      const result = approve({ orderId: order.id, actorId: user.id });

      if (!result.ok) {
        setAdjustmentError(result.error.message);
        showToast(result.error.message, "error");
        return;
      }

      setAdjustmentError(null);
      showToast(
        `Penyesuaian berat ${order.orderCode} disetujui. Pesanan dapat dilanjutkan.`,
        "success",
      );
    });
  }

  function handleRejectConfirm() {
    if (!user) {
      return;
    }

    startTransition(() => {
      const result = reject({ orderId: order.id, actorId: user.id });

      if (!result.ok) {
        setAdjustmentError(result.error.message);
        showToast(result.error.message, "error");
        return;
      }

      setAdjustmentError(null);
      setIsRejectDialogOpen(false);
      showToast(
        `Penyesuaian ditolak. Pesanan ${order.orderCode} dibatalkan dan pembayaran digital dikembalikan secara simulasi.`,
        "success",
      );
    });
  }

  function handlePayShortfall() {
    startTransition(() => {
      const result = payShortfall(order.id);

      if (!result.ok) {
        setPaymentError(result.error.message);
        showToast(result.error.message, "error");
        return;
      }

      setPaymentError(null);
      showToast("Kekurangan pembayaran berhasil disimulasikan.", "success");
    });
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/customer/orders"
        className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-600 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Kembali ke Pesanan Saya
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-body uppercase">
            Detail Pesanan
          </p>
          <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">
            {order.orderCode}
          </h1>
          <p className="mt-2 text-sm text-body">
            Dibuat {formatDateTime(order.createdAt)}
          </p>
        </div>
        <StatusBadge tone={STATUS_TONES[order.status]}>
          {STATUS_LABELS[order.status]}
        </StatusBadge>
      </div>

      {reason ? (
        <div className="mt-6 flex items-start gap-3 rounded-card border border-rejected bg-rejected-bg p-4 text-sm text-rejected-ink">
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
        <div className="mt-6 flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              key={action.type}
              type="button"
              onClick={() => setDialogAction(action)}
              disabled={isSubmitting}
              className={buttonStyles(action.type === "cancel" ? "secondary" : "primary")}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}

      {adjustment ? (
        <div className="mt-6">
          <AdjustmentApprovalCard
            order={order}
            adjustment={adjustment}
            actions={allActions}
            error={adjustmentError}
            isSubmitting={isSubmitting}
            onApprove={handleApprove}
            onReject={() => setIsRejectDialogOpen(true)}
          />
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Riwayat Perjalanan Pesanan</CardTitle>
            <p className="mt-2 text-sm text-body">
              Setiap perubahan status dicatat otomatis.
            </p>
            <div className="mt-6">
              <OrderTimeline
                history={history}
                currentStatus={order.status}
                adjustment={adjustment}
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardTitle>Rincian Pesanan</CardTitle>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Layanan</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {order.serviceNameSnapshot}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Berat tagihan</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {order.billableWeightKg} kg
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Penyerahan</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {FULFILLMENT_METHOD_LABELS[order.fulfillmentMethod]}
                  </dd>
                </div>
                {order.scheduledAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Jadwal penjemputan</dt>
                    <dd className="text-right font-medium text-navy-900">
                      {formatDateTime(order.scheduledAt)}
                    </dd>
                  </div>
                ) : null}
                {order.pickupAddress ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Alamat penjemputan</dt>
                    <dd className="max-w-[60%] text-right font-medium text-navy-900">
                      {order.pickupAddress.fullAddress}
                    </dd>
                  </div>
                ) : null}
                {order.notes ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Catatan</dt>
                    <dd className="max-w-[60%] text-right font-medium text-navy-900">
                      {order.notes}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-5 border-t border-line-200 pt-5">
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Subtotal cucian</dt>
                    <dd className="font-medium text-navy-900">
                      {formatRupiah(order.laundrySubtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Biaya antar</dt>
                    <dd className="font-medium text-navy-900">
                      {formatRupiah(order.deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
                    <dt className="font-semibold text-navy-900">Total</dt>
                    <dd className="text-lg font-bold text-navy-900">
                      {formatRupiah(order.totalPrice)}
                    </dd>
                  </div>
                </dl>
              </div>

              <AdjustmentPriceDetails order={order} adjustment={adjustment} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardTitle>Pembayaran</CardTitle>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Metode</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-body">Status</dt>
                  <dd className="text-right font-medium text-navy-900">
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                  </dd>
                </div>
                {payment?.reference ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Referensi</dt>
                    <dd className="text-right font-medium text-navy-900">
                      {payment.reference}
                    </dd>
                  </div>
                ) : null}
                {payment?.paidAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Dibayar pada</dt>
                    <dd className="text-right font-medium text-navy-900">
                      {formatDateTime(payment.paidAt)}
                    </dd>
                  </div>
                ) : null}
                {payment?.refundedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-body">Dikembalikan pada</dt>
                    <dd className="text-right font-medium text-navy-900">
                      {formatDateTime(payment.refundedAt)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>

          <AdjustmentPaymentCard
            order={order}
            topUp={topUp}
            partialRefund={partialRefund}
            canPay={user.role === "customer" && topUp !== null}
            error={paymentError}
            isSubmitting={isSubmitting}
            onPay={handlePayShortfall}
          />

          <Card>
            <CardContent className="p-5 sm:p-6">
              <CardTitle>Informasi Mitra</CardTitle>
              <div className="mt-4 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50">
                  <Store aria-hidden="true" className="h-5 w-5 text-primary-600" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-navy-900">
                    {partner?.businessName ?? order.partnerNameSnapshot}
                  </p>
                  {partner ? (
                    <>
                      <p className="mt-1 text-sm leading-relaxed text-body">
                        {partner.address}, {partner.area}
                      </p>
                      <p className="mt-1 text-sm text-body">
                        Jam operasional {partner.operatingHours.open} -{" "}
                        {partner.operatingHours.close} WIB
                      </p>
                      <p className="mt-1 text-sm text-body">
                        Hubungi {partner.phone} · Rating {partner.ratingDummy} (Contoh)
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={dialogAction !== null}
        title={dialogAction?.label ?? ""}
        description={
          dialogAction?.type === "cancel"
            ? `Batalkan pesanan ${order.orderCode}? Tindakan ini tidak dapat dibatalkan.${willRefund ? " Pembayaran digital akan dikembalikan secara simulasi." : ""}`
            : `Konfirmasi bahwa pesanan ${order.orderCode} sudah diterima?${order.paymentMethod === "cash" ? " Pembayaran tunai akan ditandai lunas." : ""}`
        }
        confirmLabel={dialogAction?.label ?? "Konfirmasi"}
        requiresNote={dialogAction?.requiresNote ?? false}
        isSubmitting={isSubmitting}
        onConfirm={confirmAction}
        onClose={() => setDialogAction(null)}
      />

      <ConfirmDialog
        open={isRejectDialogOpen}
        title="Tolak Penyesuaian"
        description={`Tolak berat timbangan mitra untuk pesanan ${order.orderCode}? Pesanan akan dibatalkan dan pencucian tidak dimulai. ${
          order.paymentMethod === "digital_simulated"
            ? "Pembayaran digital akan dikembalikan secara simulasi."
            : "Pembayaran tunai akan ditandai batal."
        } Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Tolak Penyesuaian"
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={handleRejectConfirm}
        onClose={() => setIsRejectDialogOpen(false)}
      />
    </section>
  );
}
