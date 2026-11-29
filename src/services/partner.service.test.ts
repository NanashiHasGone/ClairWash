import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import type { LaundryService, Partner, ServiceType } from "@/types/entities";
import { createContainer, type ServiceContainer } from "./container";
import { createPartnerService } from "./partner.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup(): Promise<{ container: ServiceContainer; service: ReturnType<typeof createPartnerService> }> {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return { container, service: createPartnerService(container) };
}

function findPartner(container: ServiceContainer, name: string): Partner {
  const partner = unwrap(container.repositories.partners.getAll()).find(
    (item) => item.businessName === name,
  );

  if (!partner) {
    throw new Error(`Mitra ${name} tidak ditemukan.`);
  }

  return partner;
}

describe("partner service", () => {
  it("menampilkan tiga mitra aktif dengan harga mulai sesuai seed", async () => {
    const { service } = await setup();
    const list = unwrap(service.list());

    expect(list).toHaveLength(3);
    expect(
      list.find((item) => item.businessName === "Segar Laundry Kampus")
        ?.startingPricePerKg,
    ).toBe(4_000);
    expect(
      list.find((item) => item.businessName === "Bersih Cepat Express")
        ?.startingPricePerKg,
    ).toBe(6_000);
    expect(
      list.find((item) => item.businessName === "Kinclong Home Laundry")
        ?.startingPricePerKg,
    ).toBe(3_500);
  });

  it("menghilangkan mitra nonaktif dari katalog dan detail", async () => {
    const { container, service } = await setup();
    const partner = findPartner(container, "Segar Laundry Kampus");

    expect(
      container.repositories.partners.update({ ...partner, isActive: false }).ok,
    ).toBe(true);

    expect(
      unwrap(service.list()).some((item) => item.id === partner.id),
    ).toBe(false);
    expect(unwrap(service.getDetail(partner.id))).toBeNull();
  });

  it("mencari nama mitra tanpa peduli huruf besar", async () => {
    const { service } = await setup();

    expect(unwrap(service.list({ search: "segar" }))).toHaveLength(1);
    expect(unwrap(service.list({ search: "SEGAR" }))).toHaveLength(1);
    expect(unwrap(service.list({ search: " express " }))).toHaveLength(1);
    expect(unwrap(service.list({ search: "tidak ada" }))).toHaveLength(0);
  });

  it("memfilter wilayah berdasarkan data mitra", async () => {
    const { service } = await setup();
    const options = unwrap(service.getFilterOptions());

    expect(options.areas).toEqual(
      expect.arrayContaining(["Jekan Raya", "Pahandut", "Bukit Batu"]),
    );
    expect(unwrap(service.list({ area: "Pahandut" })).map((item) => item.businessName)).toEqual([
      "Bersih Cepat Express",
    ]);
  });

  it("memfilter jenis layanan dan membuktikan mitra B tanpa Iron Only", async () => {
    const { service } = await setup();
    const names = unwrap(service.list({ serviceType: "iron_only" })).map(
      (item) => item.businessName,
    );

    expect(names).toEqual(
      expect.arrayContaining(["Segar Laundry Kampus", "Kinclong Home Laundry"]),
    );
    expect(names).not.toContain("Bersih Cepat Express");
  });

  it("memfilter metode penyerahan dan membuktikan mitra C tanpa antar-jemput", async () => {
    const { service } = await setup();

    expect(
      unwrap(service.list({ fulfillmentMethod: "pickup_delivery" })).map(
        (item) => item.businessName,
      ),
    ).toEqual(["Segar Laundry Kampus", "Bersih Cepat Express"]);
    expect(
      unwrap(service.list({ fulfillmentMethod: "dropoff_pickup" })),
    ).toHaveLength(3);
  });

  it("memfilter rentang harga berdasarkan harga mulai per kg", async () => {
    const { service } = await setup();

    expect(unwrap(service.list({ priceBand: "under_5000" })).map((item) => item.businessName)).toEqual([
      "Segar Laundry Kampus",
      "Kinclong Home Laundry",
    ]);
    expect(unwrap(service.list({ priceBand: "5000_7000" })).map((item) => item.businessName)).toEqual([
      "Bersih Cepat Express",
    ]);
    expect(unwrap(service.list({ priceBand: "above_7000" }))).toHaveLength(0);
  });

  it("memuat detail layanan aktif milik mitra yang bersangkutan", async () => {
    const { container, service } = await setup();
    const partner = findPartner(container, "Segar Laundry Kampus");
    const detail = unwrap(service.getDetail(partner.id));

    expect(detail?.partner.businessName).toBe("Segar Laundry Kampus");
    expect(detail?.services).toHaveLength(3);
    expect(detail?.services.map((item) => item.type)).toEqual(
      expect.arrayContaining<ServiceType>(["wash_only", "wash_and_iron", "iron_only"]),
    );

    const inactive = detail?.services[0] as LaundryService;
    expect(
      container.repositories.services.update({ ...inactive, isActive: false }).ok,
    ).toBe(true);
    expect(unwrap(service.getDetail(partner.id))?.services).toHaveLength(2);

    const other = findPartner(container, "Bersih Cepat Express");
    expect(unwrap(service.getDetail(other.id))?.services).toHaveLength(2);
    expect(unwrap(service.getDetail(other.id))?.services.some((item) => item.type === "iron_only")).toBe(
      false,
    );
  });

  it("tetap menampilkan detail mitra yang sedang tutup", async () => {
    const { container, service } = await setup();
    const partner = findPartner(container, "Kinclong Home Laundry");

    unwrap(container.repositories.partners.update({ ...partner, isOpen: false }));

    const detail = unwrap(service.getDetail(partner.id));
    expect(detail?.partner.isOpen).toBe(false);
    expect(detail?.partner.pickupDeliveryAvailable).toBe(false);
  });

  it("mengembalikan null untuk id tidak ditemukan", async () => {
    const { service } = await setup();

    expect(unwrap(service.getDetail("ptn_tidak_ada"))).toBeNull();
  });

  it("mengurutkan rekomendasi dari rating dan membatasi jumlahnya", async () => {
    const { service } = await setup();

    expect(unwrap(service.getFeatured()).map((item) => item.businessName)).toEqual([
      "Segar Laundry Kampus",
      "Bersih Cepat Express",
      "Kinclong Home Laundry",
    ]);
    expect(unwrap(service.getFeatured(2))).toHaveLength(2);
  });

  it("menolak filter dan id tidak valid dengan Result gagal", async () => {
    const { service } = await setup();

    const badFilter = service.list({ serviceType: "invalid" as ServiceType });
    expect(badFilter.ok).toBe(false);
    if (!badFilter.ok) {
      expect(badFilter.error.code).toBe("VALIDATION_FAILED");
    }

    const badId = service.getDetail("   ");
    expect(badId.ok).toBe(false);
  });

  it("meneruskan kegagalan repository tanpa melempar error", async () => {
    const container = createContainer(createMemoryStorageAdapter());
    container.repositories.partners.getAll = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = createPartnerService(container).list();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
