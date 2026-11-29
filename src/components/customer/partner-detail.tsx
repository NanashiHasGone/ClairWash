"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Phone,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { ServiceCard } from "@/components/customer/service-card";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { usePartnerDetail } from "@/hooks/use-partners";
import {
  FULFILLMENT_METHOD_LABELS,
} from "@/lib/constants/catalog";
import { formatRupiah } from "@/lib/utils/currency";

export function PartnerDetail({ partnerId }: { partnerId: string }) {
  const { data, isLoading, error, retry } = usePartnerDetail(partnerId);

  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat detail mitra...</span>
        <LoadingSkeleton className="h-9 w-2/3" />
        <LoadingSkeleton className="mt-6 aspect-video w-full" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <LoadingSkeleton className="h-32" />
          <LoadingSkeleton className="h-32" />
        </div>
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

  if (!data) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Mitra tidak ditemukan"
          description="Mitra yang Anda cari tidak tersedia atau sudah tidak aktif. Silakan kembali ke katalog untuk memilih mitra lain."
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Kembali ke Katalog
          </Link>
        </EmptyState>
      </section>
    );
  }

  const { partner, services } = data;
  const rating = partner.ratingDummy.toFixed(1).replace(".", ",");
  const firstService = services[0];
  const orderHref = firstService
    ? `/customer/checkout?${new URLSearchParams({ partner: partner.id, service: firstService.id }).toString()}`
    : null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/laundry"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Kembali ke katalog
      </Link>

      <div className="relative mt-5 aspect-video w-full overflow-hidden rounded-card bg-primary-50">
        <Image
          src={partner.imageUrl}
          alt={`Ilustrasi ${partner.businessName}`}
          fill
          sizes="(min-width: 1024px) 1280px, 100vw"
          className="object-cover"
          priority
        />
        <span className="absolute left-4 top-4">
          <StatusBadge tone={partner.isOpen ? "confirmed" : "waiting"}>
            {partner.isOpen ? "Buka" : "Tutup"}
          </StatusBadge>
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
            {partner.businessName}
          </h1>
          <p className="mt-2 text-sm text-body">{partner.description}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-body">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="h-4 w-4 text-primary-600" />
              {partner.area}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star aria-hidden="true" className="h-4 w-4 text-waiting" />
              {rating} · <span className="text-xs">Contoh</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock aria-hidden="true" className="h-4 w-4 text-primary-600" />
              {partner.operatingHours.open} - {partner.operatingHours.close}
            </span>
          </div>

          {!partner.isOpen ? (
            <p className="mt-5 rounded-control bg-waiting-bg p-4 text-sm text-waiting-ink">
              Mitra sedang tutup. Anda masih dapat melihat layanan, tetapi
              pemesanan tidak dapat dilakukan sampai mitra dibuka kembali.
            </p>
          ) : null}

          <div className="mt-8" id="layanan">
            <h2 className="text-xl font-bold text-navy-900">
              Layanan tersedia
            </h2>
            <p className="mt-1 text-sm text-body">
              Pilih salah satu layanan untuk melanjutkan ke pemesanan.
            </p>
            <div className="mt-4 space-y-4">
              {services.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  partnerId={partner.id}
                  partnerName={partner.businessName}
                  disabled={!partner.isOpen}
                />
              ))}
            </div>
          </div>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <Card>
            <CardContent>
              <CardTitle>Info mitra</CardTitle>
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-xs text-body">Alamat</dt>
                  <dd className="mt-0.5 text-navy-900">{partner.address}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Telepon</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-navy-900">
                    <Phone aria-hidden="true" className="h-4 w-4 text-primary-600" />
                    {partner.phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Jam operasional</dt>
                  <dd className="mt-0.5 text-navy-900">
                    {partner.operatingHours.open} - {partner.operatingHours.close}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Minimum berat</dt>
                  <dd className="mt-0.5 text-navy-900">
                    {partner.minimumWeight} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Biaya antar-jemput</dt>
                  <dd className="mt-0.5 text-navy-900">
                    {formatRupiah(partner.deliveryFee)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Metode penyerahan</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {partner.pickupDeliveryAvailable ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-50 px-2.5 py-1 text-xs font-medium text-navy-900">
                        <Truck aria-hidden="true" className="h-3.5 w-3.5 text-primary-600" />
                        {FULFILLMENT_METHOD_LABELS.pickup_delivery}
                      </span>
                    ) : null}
                    {partner.dropoffPickupAvailable ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-50 px-2.5 py-1 text-xs font-medium text-navy-900">
                        <Store aria-hidden="true" className="h-3.5 w-3.5 text-primary-600" />
                        {FULFILLMENT_METHOD_LABELS.dropoff_pickup}
                      </span>
                    ) : null}
                  </dd>
                </div>
              </dl>
              <div className="mt-6">
                {orderHref && partner.isOpen ? (
                  <Link href={orderHref} className={`${buttonStyles("primary")} w-full`}>
                    Pesan Sekarang
                  </Link>
                ) : !partner.isOpen ? (
                  <a
                    href="#layanan"
                    aria-disabled="true"
                    className={`${buttonStyles("primary")} w-full pointer-events-none opacity-60`}
                  >
                    Pesan Sekarang
                  </a>
                ) : (
                  <p className="rounded-control bg-surface-50 p-3 text-xs text-body">
                    Belum ada layanan aktif yang dapat dipesan dari mitra ini.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </section>
  );
}
