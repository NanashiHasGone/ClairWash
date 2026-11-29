"use client";

import { useState } from "react";
import { PartnerCard } from "@/components/customer/partner-card";
import { PartnerFilterBar } from "@/components/customer/partner-filter-bar";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { PartnerCardSkeleton } from "@/components/ui/loading-skeleton";
import {
  usePartnerCatalog,
  usePartnerFilterOptions,
} from "@/hooks/use-partners";
import type { PartnerFilters } from "@/services/partner.service";

export function PartnerCatalog() {
  const [filters, setFilters] = useState<PartnerFilters>({});
  const catalog = usePartnerCatalog(filters);
  const options = usePartnerFilterOptions();

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-navy-900 sm:text-4xl">
          Cari laundry di Palangka Raya
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-body sm:text-base">
          Bandingkan mitra contoh, layanan, harga per kilogram, dan cara
          penyerahan. Semua data di halaman ini bersifat simulasi.
        </p>
      </div>

      <div className="mt-8">
        <PartnerFilterBar
          filters={filters}
          areas={options.data?.areas ?? []}
          onChange={setFilters}
        />
      </div>

      {catalog.isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <PartnerCardSkeleton key={item} />
          ))}
        </div>
      ) : null}

      {catalog.error ? (
        <QueryErrorState message={catalog.error} onRetry={catalog.retry} />
      ) : null}

      {!catalog.isLoading && !catalog.error && catalog.data?.length === 0 ? (
        <EmptyState
          title="Tidak ada mitra yang cocok"
          description="Coba ubah kata kunci atau longgarkan filter agar mitra lain muncul."
        >
          <button
            type="button"
            onClick={() => setFilters({})}
            className={buttonStyles("primary")}
          >
            Hapus Semua Filter
          </button>
        </EmptyState>
      ) : null}

      {!catalog.isLoading && !catalog.error && catalog.data && catalog.data.length > 0 ? (
        <>
          <p className="mb-4 text-sm text-body" role="status">
            Menampilkan {catalog.data.length} mitra
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.data.map((partner, index) => (
              <PartnerCard
                key={partner.id}
                partner={partner}
                priority={index === 0}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
