"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";
import {
  FULFILLMENT_METHOD_LABELS,
  PRICE_BANDS,
  SERVICE_TYPE_LABELS,
  type PriceBandId,
} from "@/lib/constants/catalog";
import {
  FULFILLMENT_METHODS,
  SERVICE_TYPES,
  type FulfillmentMethod,
  type ServiceType,
} from "@/types/entities";
import type { PartnerFilters } from "@/services/partner.service";

interface Option {
  value: string;
  label: string;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-40 flex-1 flex-col gap-1">
      <span className="text-xs font-medium text-navy-900">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none transition-colors duration-150 focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function asServiceType(value: string): ServiceType | undefined {
  return SERVICE_TYPES.find((item) => item === value);
}

function asPriceBand(value: string): PriceBandId | undefined {
  return PRICE_BANDS.find((item) => item.id === value)?.id;
}

function asFulfillmentMethod(value: string): FulfillmentMethod | undefined {
  return FULFILLMENT_METHODS.find((item) => item === value);
}

export function PartnerFilterBar({
  filters,
  areas,
  onChange,
}: {
  filters: PartnerFilters;
  areas: string[];
  onChange: (filters: PartnerFilters) => void;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<PartnerFilters>(filters);

  const areaOptions: Option[] = [
    { value: "", label: "Semua wilayah" },
    ...areas.map((area) => ({ value: area, label: area })),
  ];
  const serviceOptions: Option[] = [
    { value: "", label: "Semua layanan" },
    ...SERVICE_TYPES.map((type) => ({
      value: type,
      label: SERVICE_TYPE_LABELS[type],
    })),
  ];
  const priceOptions: Option[] = [
    { value: "", label: "Semua harga" },
    ...PRICE_BANDS.map((band) => ({ value: band.id, label: band.label })),
  ];
  const methodOptions: Option[] = [
    { value: "", label: "Semua metode" },
    ...FULFILLMENT_METHODS.map((method) => ({
      value: method,
      label: FULFILLMENT_METHOD_LABELS[method],
    })),
  ];

  const activeCount = [
    filters.search,
    filters.area,
    filters.serviceType,
    filters.priceBand,
    filters.fulfillmentMethod,
  ].filter(Boolean).length;

  function apply(value: PartnerFilters) {
    onChange(value);
    setSheetOpen(false);
  }

  function reset() {
    apply({});
    setDraft({});
  }

  return (
    <div className="mb-8">
      <TextInput
        label="Cari nama mitra"
        name="partner-search"
        type="search"
        placeholder="Contoh: Segar Laundry"
        value={filters.search ?? ""}
        onChange={(event) =>
          onChange({ ...filters, search: event.target.value })
        }
      />

      <div className="mt-4 hidden flex-wrap items-end gap-3 md:flex">
        <FilterSelect
          label="Wilayah"
          value={filters.area ?? ""}
          options={areaOptions}
          onChange={(value) => onChange({ ...filters, area: value || undefined })}
        />
        <FilterSelect
          label="Jenis layanan"
          value={filters.serviceType ?? ""}
          options={serviceOptions}
          onChange={(value) =>
            onChange({ ...filters, serviceType: asServiceType(value) })
          }
        />
        <FilterSelect
          label="Rentang harga"
          value={filters.priceBand ?? ""}
          options={priceOptions}
          onChange={(value) =>
            onChange({ ...filters, priceBand: asPriceBand(value) })
          }
        />
        <FilterSelect
          label="Metode penyerahan"
          value={filters.fulfillmentMethod ?? ""}
          options={methodOptions}
          onChange={(value) =>
            onChange({
              ...filters,
              fulfillmentMethod: asFulfillmentMethod(value),
            })
          }
        />
        <button type="button" onClick={reset} className={buttonStyles("ghost")}>
          Atur Ulang
        </button>
      </div>

      <div className="mt-4 md:hidden">
        <button
          type="button"
          onClick={() => {
            setDraft(filters);
            setSheetOpen(true);
          }}
          className={buttonStyles("secondary")}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
        >
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
          Filter{activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
      </div>

      {sheetOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter mitra"
        >
          <button
            type="button"
            aria-label="Tutup filter"
            className="absolute inset-0 bg-navy-900/40"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] space-y-4 overflow-y-auto rounded-t-card bg-white p-5 pb-8 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-900">Filter mitra</h2>
              <button
                type="button"
                aria-label="Tutup filter"
                onClick={() => setSheetOpen(false)}
                className="rounded-control p-1 text-body transition-colors duration-150 hover:bg-surface-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <FilterSelect
              label="Wilayah"
              value={draft.area ?? ""}
              options={areaOptions}
              onChange={(value) => setDraft({ ...draft, area: value || undefined })}
            />
            <FilterSelect
              label="Jenis layanan"
              value={draft.serviceType ?? ""}
              options={serviceOptions}
              onChange={(value) =>
                setDraft({ ...draft, serviceType: asServiceType(value) })
              }
            />
            <FilterSelect
              label="Rentang harga"
              value={draft.priceBand ?? ""}
              options={priceOptions}
              onChange={(value) =>
                setDraft({ ...draft, priceBand: asPriceBand(value) })
              }
            />
            <FilterSelect
              label="Metode penyerahan"
              value={draft.fulfillmentMethod ?? ""}
              options={methodOptions}
              onChange={(value) =>
                setDraft({
                  ...draft,
                  fulfillmentMethod: asFulfillmentMethod(value),
                })
              }
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => apply(draft)}
                className={`${buttonStyles("primary")} flex-1`}
              >
                Terapkan Filter
              </button>
              <button
                type="button"
                onClick={reset}
                className={`${buttonStyles("secondary")} flex-1`}
              >
                Atur Ulang
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
