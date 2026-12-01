export interface GarmentWeight {
  id: string;
  label: string;
  kgPerItem: number;
}

/**
 * Average weight per garment in kilograms. This is the only source of truth for
 * the customer weight estimator; UI code must not duplicate these values.
 */
export const GARMENT_WEIGHTS = [
  { id: "kaos", label: "Kaos", kgPerItem: 0.2 },
  { id: "kemeja", label: "Kemeja", kgPerItem: 0.25 },
  { id: "celana_panjang", label: "Celana panjang", kgPerItem: 0.5 },
  { id: "celana_pendek", label: "Celana pendek", kgPerItem: 0.25 },
  { id: "jaket", label: "Jaket", kgPerItem: 0.8 },
  { id: "sweater_hoodie", label: "Sweater atau hoodie", kgPerItem: 0.6 },
  { id: "pakaian_dalam", label: "Pakaian dalam", kgPerItem: 0.1 },
  { id: "kaus_kaki", label: "Kaus kaki (sepasang)", kgPerItem: 0.05 },
  { id: "handuk", label: "Handuk", kgPerItem: 0.4 },
  { id: "seprai", label: "Seprai", kgPerItem: 0.9 },
  { id: "sarung_bantal", label: "Sarung bantal", kgPerItem: 0.15 },
] as const satisfies readonly GarmentWeight[];

export type GarmentId = (typeof GARMENT_WEIGHTS)[number]["id"];

export type GarmentItemCounts = Readonly<Record<string, unknown>>;
