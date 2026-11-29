"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardList, CreditCard, Truck } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  FULFILLMENT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants/catalog";
import {
  dashboardPaths,
} from "@/lib/constants/dashboard-navigation";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/constants/order-status";
import { formatDateTime } from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import type { Order, Payment } from "@/types/entities";

interface OrderConfirmationProps {
  order: Order;
  payment: Payment | null;
  isSimulating: boolean;
  onSimulatePayment: () => void;
}

export function OrderConfirmation({
  order,
  payment,
  isSimulating,
  onSimulatePayment,
}: OrderConfirmationProps) {
  const canSimulate =
    order.paymentMethod === "digital_simulated" &&
    order.paymentStatus === "unpaid" &&
    payment?.status === "unpaid";

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 rounded-card border border-confirmed-bg bg-confirmed-bg p-5">
        <CheckCircle2 aria-hidden="true" className="h-8 w-8 shrink-0 text-primary-600" />
        <div>
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">
            Pesanan berhasil dibuat
          </h1>
          <p className="mt-1 text-sm text-body">
            Kode pesanan Anda: <strong className="text-navy-900">{order.orderCode}</strong>
          </p>
        </div>
      </div>

      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Status pesanan</CardTitle>
            <StatusBadge tone={STATUS_TONES[order.status]}>
              {STATUS_LABELS[order.status]}
            </StatusBadge>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Mitra akan meninjau pesanan Anda. Setelah dikonfirmasi, Anda akan
            mendapat pembaruan status pada halaman pesanan.
          </p>

          <dl className="mt-6 space-y-3 border-t border-line-200 pt-5 text-sm">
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
              <dt className="text-body">Berat tagihan</dt>
              <dd className="text-right font-medium text-navy-900">
                {order.billableWeightKg} kg
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-body">
                <Truck aria-hidden="true" className="h-4 w-4" />
                Penyerahan
              </dt>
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
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Rincian pembayaran</CardTitle>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-body">Subtotal cucian</dt>
              <dd className="font-medium text-navy-900">
                {formatRupiah(order.laundrySubtotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-body">Ongkir</dt>
              <dd className="font-medium text-navy-900">
                {formatRupiah(order.deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line-200 pt-3">
              <dt className="font-semibold text-navy-900">Total</dt>
              <dd className="text-lg font-bold text-primary-600">
                {formatRupiah(order.totalPrice)}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface-50 p-4 text-sm">
            <span className="flex items-center gap-2 text-body">
              <CreditCard aria-hidden="true" className="h-4 w-4" />
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </span>
            <StatusBadge tone={order.paymentStatus === "paid" ? "completed" : "waiting"}>
              {order.paymentStatus === "paid" ? "Lunas" : "Belum Dibayar"}
            </StatusBadge>
          </div>
          {payment?.reference ? (
            <p className="mt-3 text-xs text-body">
              Referensi simulasi: {payment.reference}
            </p>
          ) : null}
          <dl className="mt-4 space-y-1 rounded-control bg-surface-50 p-4 text-xs text-body">
            <div className="flex justify-between gap-3">
              <dt>Komisi platform ({order.commissionRateSnapshot}%)</dt>
              <dd>{formatRupiah(order.commissionAmount)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Estimasi bersih mitra</dt>
              <dd>{formatRupiah(order.partnerNetAmount)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        {canSimulate ? (
          <Button
            type="button"
            isLoading={isSimulating}
            onClick={onSimulatePayment}
          >
            Simulasikan Pembayaran Berhasil
          </Button>
        ) : null}
        <Link
          href={`/customer/orders/${order.id}`}
          className={buttonStyles(canSimulate ? "secondary" : "primary")}
        >
          <ClipboardList aria-hidden="true" className="h-4 w-4" />
          Lihat Pesanan
        </Link>
        <Link
          href={dashboardPaths.customer}
          className={buttonStyles("secondary")}
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </section>
  );
}
