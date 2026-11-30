import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import type {
  ClairWashData,
  LaundryService,
  Partner,
  ServiceType,
  User,
} from "@/types/entities";
import { validateDataIntegrity } from "@/lib/data-integrity";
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

function findUser(container: ServiceContainer, email: string): User {
  const user = unwrap(container.repositories.users.getAll()).find(
    (item) => item.email === email,
  );

  if (!user) {
    throw new Error(`Pengguna ${email} tidak ditemukan.`);
  }

  return user;
}

function snapshotData(container: ServiceContainer): ClairWashData {
  const settings = unwrap(container.repositories.settings.getAll())[0];
  const meta = unwrap(container.repositories.meta.getAll())[0];

  if (!settings || !meta) {
    throw new Error("Pengaturan atau meta seed tidak lengkap.");
  }

  return {
    users: unwrap(container.repositories.users.getAll()),
    credentials: unwrap(container.repositories.credentials.getAll()),
    partners: unwrap(container.repositories.partners.getAll()),
    services: unwrap(container.repositories.services.getAll()),
    addresses: unwrap(container.repositories.addresses.getAll()),
    orders: unwrap(container.repositories.orders.getAll()),
    orderHistory: unwrap(container.repositories.orderHistory.getAll()),
    orderAdjustments: unwrap(container.repositories.orderAdjustments.getAll()),
    payments: unwrap(container.repositories.payments.getAll()),
    notifications: unwrap(container.repositories.notifications.getAll()),
    settings,
    meta,
  };
}

const profileInput = {
  businessName: "Segar Laundry Kampus Update",
  description: "Laundry kampus dengan layanan lengkap.",
  address: "Jl. Contoh Jekan Raya No. 7, Jekan Raya",
  area: "Jekan Raya",
  serviceAreas: ["Jekan Raya", "Pahandut"],
  phone: "081234567890",
  operatingHours: { open: "08:00", close: "17:30" },
  minimumWeight: 3,
  deliveryFee: 12_000,
  pickupDeliveryAvailable: true,
  dropoffPickupAvailable: true,
  isOpen: true,
  imageUrl: "/images/partners/partner-a.svg" as const,
};

const serviceInput = {
  name: "Cuci Express",
  type: "wash_only" as const,
  description: "Cuci cepat tanpa setrika.",
  pricePerKg: 5_000,
  minimumChargeKg: 3,
  estimatedHours: 12,
  isActive: true,
};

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

describe("partner owner operations", () => {
  it("mengambil profil dan layanan sesuai pemilik", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const ownerB = findUser(container, "partner-b@clairwash.demo");
    const customer = findUser(container, "customer@clairwash.demo");
    const partnerA = findPartner(container, "Segar Laundry Kampus");
    const partnerB = findPartner(container, "Bersih Cepat Express");

    expect(unwrap(service.getForOwner(ownerA.id))?.id).toBe(partnerA.id);
    expect(unwrap(service.getForOwner(ownerB.id))?.id).toBe(partnerB.id);
    expect(unwrap(service.listServicesForOwner(ownerA.id)).every(
      (item) => item.partnerId === partnerA.id,
    )).toBe(true);
    expect(service.getForOwner(customer.id).ok).toBe(false);
  });

  it("menghitung statistik dan pendapatan dari pesanan selesai", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const ownerB = findUser(container, "partner-b@clairwash.demo");

    expect(unwrap(service.getDashboardStats(ownerA.id))).toEqual({
      newOrders: 0,
      activeOrders: 0,
      completedOrders: 1,
      grossTotal: 38_000,
      estimatedNet: 25_200,
    });
    expect(unwrap(service.getEarningsForOwner(ownerA.id))).toEqual({
      grossTotal: 38_000,
      commissionTotal: 2_800,
      netTotal: 25_200,
      deliveryTotal: 10_000,
      completedCount: 1,
    });
    expect(unwrap(service.getDashboardStats(ownerB.id))).toMatchObject({
      newOrders: 1,
      activeOrders: 2,
      completedOrders: 0,
      grossTotal: 0,
    });
  });

  it("membuat, mengubah, dan mengarsipkan layanan milik sendiri", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const ownerB = findUser(container, "partner-b@clairwash.demo");

    const created = unwrap(service.createService(ownerA.id, serviceInput));
    expect(created.partnerId).toBe(
      findPartner(container, "Segar Laundry Kampus").id,
    );

    const updated = unwrap(
      service.updateService(ownerA.id, created.id, {
        ...serviceInput,
        name: "Cuci Express Update",
      }),
    );
    expect(updated.name).toBe("Cuci Express Update");

    const archived = unwrap(
      service.setServiceActive(ownerA.id, created.id, false),
    );
    expect(archived.isActive).toBe(false);
    expect(service.updateService(ownerB.id, created.id, serviceInput).ok).toBe(
      false,
    );
  });

  it("menolak layanan aktif tanpa harga", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const result = service.createService(ownerA.id, {
      ...serviceInput,
      pricePerKg: 0,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("menyimpan profil tanpa merusak snapshot pesanan lama", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const before = unwrap(
      container.repositories.orders.getAll(),
    ).find((order) => order.orderCode.endsWith("0001"));

    expect(before).toBeDefined();
    const updated = unwrap(service.updateProfile(ownerA.id, profileInput));
    expect(updated.businessName).toBe(profileInput.businessName);
    expect(updated.deliveryFee).toBe(12_000);

    const after = unwrap(
      container.repositories.orders.getById(before?.id ?? ""),
    );
    expect(after?.partnerNameSnapshot).toBe("Segar Laundry Kampus");
    expect(after?.deliveryFee).toBe(10_000);
    expect(validateDataIntegrity(snapshotData(container)).ok).toBe(true);
  });

  it("tetap mengizinkan owner mitra nonaktif mengelola profil", async () => {
    const { container, service } = await setup();
    const ownerA = findUser(container, "partner-a@clairwash.demo");
    const partnerA = findPartner(container, "Segar Laundry Kampus");

    unwrap(
      container.repositories.partners.update({
        ...partnerA,
        isActive: false,
      }),
    );

    expect(unwrap(service.getForOwner(ownerA.id))?.isActive).toBe(false);
    expect(
      unwrap(service.updateProfile(ownerA.id, profileInput)).businessName,
    ).toBe(profileInput.businessName);
  });
});
