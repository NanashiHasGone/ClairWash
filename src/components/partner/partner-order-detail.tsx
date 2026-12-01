"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, CircleAlert, Clock3, Store } from "lucide-react";
import { OrderTimeline } from "@/components/customer/order-timeline";
import { PartnerInactiveBanner } from "@/components/partner/partner-inactive-banner";
import { PartnerOrderActions } from "@/components/partner/partner-order-actions";
import { WeightAdjustmentCard } from "@/components/partner/weight-adjustment-card";
import { AdjustmentPaymentCard } from "@/components/shared/adjustment-payment-card";
import { AdjustmentPriceDetails } from "@/components/shared/adjustment-price-details";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { usePartnerOrderDetail } from "@/hooks/use-partner-orders";
import { usePartnerProfile } from "@/hooks/use-partner-profile";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { useWeightAdjustment } from "@/hooks/use-weight-adjustment";
import {
  FULFILLMENT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
} from "@/lib/constants/catalog";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatRupiah } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import type { WeightAdjustmentPreview } from "@/services/order.service";
import { selectAdjustmentPayments } from "@/services/payment.service";

export function PartnerOrderDetail({ orderId }: { orderId: string }) {
  const { user, isReady } = useSession();
  const actorUserId = user?.id ?? null;
  const { data, isLoading, error, retry } = usePartnerOrderDetail(
    orderId,
    actorUserId,
  );
  const profile = usePartnerProfile(actorUserId);
  const { showToast } = useToast();
  const { actions: getActions, preview: buildPreview, recordWeight } =
    useWeightAdjustment();
  const [weightInput, setWeightInput] = useState("");
  const [weightPreview, setWeightPreview] =
    useState<WeightAdjustmentPreview | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [isRecording, startRecording] = useTransition();

  if (!isReady || isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat detail pesanan...</span>
        <LoadingSkeleton className="h-24 rounded-card" />
        <LoadingSkeleton className="h-72 rounded-card" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <QueryErrorState message={error} onRetry={retry} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <EmptyState
          icon={CircleAlert}
          title="Pesanan tidak ditemukan"
          description="Pesanan ini bukan milik usaha Anda atau sudah dihapus."
        >
          <Link href="/partner/orders" className={buttonStyles("primary")}>
            Kembali ke pesanan masuk
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { order, payment, payments, adjustment, history } = data;
  const { topUp, partialRefund } = selectAdjustmentPayments(payments);
  const allActions = getActions(order, "partner");
  const actions = allActions.filter((action) => action.kind === "transition");
  const weightAction = allActions.find(
    (action) => action.type === "record_weight",
  );
  const isAwaitingApproval = order.status === "awaiting_customer_approval";

  function handleWeightChange(value: string) {
    setWeightInput(value);
    const result = buildPreview(order, value);

    if (!result.ok) {
      setWeightPreview(null);
      setWeightError(result.error.message);
      return;
    }

    setWeightPreview(result.value);
    setWeightError(null);
  }

  function handleWeightSubmit() {
    if (!user || !weightAction || !weightPreview) {
      return;
    }

    startRecording(() => {
      const result = recordWeight({
        orderId: order.id,
        actorId: user.id,
        actualWeightKg: weightInput,
      });

      if (!result.ok) {
        setWeightError(result.error.message);
        showToast(result.error.message, "error");
        return;
      }

      setWeightError(null);
      showToast(
        result.value.adjustment.requiredApproval
          ? `Berat ${order.orderCode} dicatat dan menunggu persetujuan pelanggan.`
          : `Berat ${order.orderCode} dicatat. Pesanan dapat dilanjutkan.`,
        "success",
      );
    });
  }

  return (
    <section className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/partner/orders"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Kembali ke pesanan masuk
      </Link>
      {profile.data ? (
        <PartnerInactiveBanner isActive={profile.data.isActive} />
      ) : null}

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
          {order.rejectionReason ? (
            <p className="mt-4 rounded-control bg-rejected-bg px-4 py-3 text-sm text-rejected-ink">
              Alasan penolakan: {order.rejectionReason}
            </p>
          ) : null}
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-navy-900">
              Aksi Pesanan
            </h2>
            <div className="mt-3">
              {isAwaitingApproval ? (
                <p className="flex items-start gap-2 rounded-control bg-waiting-bg px-4 py-3 text-sm font-medium text-waiting-ink">
                  <Clock3 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  Menunggu persetujuan pelanggan. Pencucian belum dimulai.
                </p>
              ) : (
                <PartnerOrderActions order={order} actions={actions} />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {weightAction ? (
        <WeightAdjustmentCard
          order={order}
          action={weightAction}
          weightInput={weightInput}
          preview={weightPreview}
          error={weightError}
          isSubmitting={isRecording}
          onChange={handleWeightChange}
          onSubmit={handleWeightSubmit}
        />
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Data Pelanggan</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-body">Nama</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.customerNameSnapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Telepon</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.customerPhoneSnapshot}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Penyerahan</dt>
                <dd className="text-right font-medium text-navy-900">
                  {FULFILLMENT_METHOD_LABELS[order.fulfillmentMethod]}
                </dd>
              </div>
              <div>
                <dt className="text-body">Alamat</dt>
                <dd className="mt-1 font-medium leading-relaxed text-navy-900">
                  {order.pickupAddress?.fullAddress ?? "Alamat tidak tersedia."}
                </dd>
              </div>
              {order.pickupAddress?.notes ? (
                <div>
                  <dt className="text-body">Catatan</dt>
                  <dd className="mt-1 font-medium text-navy-900">
                    {order.pickupAddress.notes}
                  </dd>
                </div>
              ) : null}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Rincian Pesanan</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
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
                <dt className="text-body">Jenis</dt>
                <dd className="text-right font-medium text-navy-900">
                  {SERVICE_TYPE_LABELS[order.serviceTypeSnapshot]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Berat tagihan</dt>
                <dd className="text-right font-medium text-navy-900">
                  {order.billableWeightKg} kg
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Tarif per kg</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.pricePerKgSnapshot)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Subtotal cuci</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.laundrySubtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Biaya antar</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
                <dt className="font-semibold text-navy-900">Total</dt>
                <dd className="font-bold text-navy-900">
                  {formatRupiah(order.totalPrice)}
                </dd>
              </div>
            </dl>

            <AdjustmentPriceDetails order={order} adjustment={adjustment} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <CardTitle>Pembayaran</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-body">Metode</dt>
                <dd className="text-right font-medium text-navy-900">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Status</dt>
                <dd className="text-right font-medium text-navy-900">
                  {payment
                    ? PAYMENT_STATUS_LABELS[payment.status]
                    : "Belum tersedia"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-body">Komisi platform</dt>
                <dd className="text-right font-medium text-navy-900">
                  {formatRupiah(order.commissionAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
                <dt className="font-semibold text-navy-900">
                  Pendapatan Anda
                </dt>
                <dd className="font-bold text-navy-900">
                  {formatRupiah(order.partnerNetAmount)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <AdjustmentPaymentCard
          order={order}
          topUp={topUp}
          partialRefund={partialRefund}
          canPay={false}
          error={null}
          isSubmitting={false}
        />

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

      <p className="flex items-start gap-2 text-xs text-body">
        <Store aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        Nilai layanan, komisi, dan ongkir pada pesanan ini adalah catatan historis
        dan tidak berubah saat Anda mengedit layanan atau profil usaha.
      </p>
    </section>
  );
}
