"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PartnerCard } from "@/components/customer/partner-card";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { PartnerCardSkeleton } from "@/components/ui/loading-skeleton";
import { useFeaturedPartners } from "@/hooks/use-partners";

export function FeaturedPartners() {
  const { data, isLoading, error, retry } = useFeaturedPartners(3);

  return (
    <section className="bg-surface-50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-accent-600">
              REKOMENDASI MITRA
            </p>
            <h2 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">
              Mulai dari mitra contoh ini
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-body">
              Urutan berdasarkan rating contoh, bukan penilaian pelanggan
              sungguhan. Buka detail untuk melihat layanan dan harganya.
            </p>
          </div>
          <Link href="/laundry" className={buttonStyles("secondary")}>
            Lihat Semua Mitra
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <PartnerCardSkeleton key={item} />
              ))}
            </div>
          ) : null}

          {error ? (
            <QueryErrorState message={error} onRetry={retry} />
          ) : null}

          {!isLoading && !error && data?.length === 0 ? (
            <EmptyState
              title="Belum ada mitra"
              description="Mitra contoh belum tersedia. Coba muat ulang halaman ini."
            />
          ) : null}

          {!isLoading && !error && data && data.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((partner, index) => (
                <PartnerCard
                  key={partner.id}
                  partner={partner}
                  priority={index === 0}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
