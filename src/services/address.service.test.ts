import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { createContainer } from "./container";
import { createAddressService } from "./address.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup() {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return container;
}

function findCustomer(container: ReturnType<typeof createContainer>, email: string) {
  const user = unwrap(container.repositories.users.getAll()).find(
    (item) => item.email === email,
  );
  if (!user) {
    throw new Error(`Pengguna ${email} tidak ditemukan.`);
  }
  return user;
}

describe("address service", () => {
  it("hanya mengembalikan alamat milik pelanggan yang bersangkutan", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const dimas = findCustomer(container, "customer2@clairwash.demo");
    const service = createAddressService(container);

    const raniAddresses = unwrap(service.listForCustomer(rani.id));
    expect(raniAddresses).toHaveLength(2);
    expect(
      raniAddresses.every((address) => address.customerId === rani.id),
    ).toBe(true);

    const dimasAddresses = unwrap(service.listForCustomer(dimas.id));
    expect(dimasAddresses).toHaveLength(1);
    expect(dimasAddresses[0]?.customerId).toBe(dimas.id);
  });

  it("menolak pelanggan tidak ditemukan", async () => {
    const container = await setup();
    const result = createAddressService(container).listForCustomer(
      "usr_tidak_ada",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("NOT_FOUND");
    }
  });

  it("meneruskan error repository", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    container.repositories.addresses.getAll = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = createAddressService(container).listForCustomer(rani.id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});

describe("address mutations", () => {
  const validInput = {
    label: "Kantor",
    recipientName: "Rani Pratiwi",
    phone: "0812-0000-0099",
    fullAddress: "Jl. Contoh Kantor No. 9, Jekan Raya",
  };

  it("menambah alamat untuk pelanggan yang masuk", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);
    const before = unwrap(service.listForCustomer(rani.id)).length;

    const created = unwrap(service.createAddress(rani.id, validInput));

    expect(created.id).toMatch(/^adr_/);
    expect(created.customerId).toBe(rani.id);
    expect(created.label).toBe(validInput.label);
    expect(unwrap(service.listForCustomer(rani.id))).toHaveLength(before + 1);
  });

  it("menolak input alamat yang tidak valid", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);

    const emptyLabel = service.createAddress(rani.id, {
      ...validInput,
      label: "   ",
    });
    expect(emptyLabel.ok).toBe(false);
    if (!emptyLabel.ok) {
      expect(emptyLabel.error.code).toBe("VALIDATION_FAILED");
    }

    const shortPhone = service.createAddress(rani.id, {
      ...validInput,
      phone: "123",
    });
    expect(shortPhone.ok).toBe(false);
    if (!shortPhone.ok) {
      expect(shortPhone.error.message).toContain("telepon");
    }
  });

  it("mengubah alamat milik sendiri dan menyimpannya", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);
    const address = unwrap(service.listForCustomer(rani.id))[0];

    if (!address) {
      throw new Error("Alamat seed Rani tidak ditemukan.");
    }

    const updated = unwrap(
      service.updateAddress(rani.id, address.id, {
        ...validInput,
        label: "Kos Baru",
      }),
    );

    expect(updated.id).toBe(address.id);
    expect(updated.customerId).toBe(rani.id);
    expect(updated.label).toBe("Kos Baru");
    expect(
      unwrap(container.repositories.addresses.getById(address.id))?.label,
    ).toBe("Kos Baru");
  });

  it("pelanggan lain tidak dapat mengubah atau menghapus alamat", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const dimas = findCustomer(container, "customer2@clairwash.demo");
    const service = createAddressService(container);
    const address = unwrap(service.listForCustomer(rani.id))[0];

    if (!address) {
      throw new Error("Alamat seed Rani tidak ditemukan.");
    }

    const update = service.updateAddress(dimas.id, address.id, validInput);
    expect(update.ok).toBe(false);
    if (!update.ok) {
      expect(update.error.code).toBe("FORBIDDEN");
    }

    const remove = service.deleteAddress(dimas.id, address.id);
    expect(remove.ok).toBe(false);
    if (!remove.ok) {
      expect(remove.error.code).toBe("FORBIDDEN");
    }

    expect(
      unwrap(container.repositories.addresses.getById(address.id))?.label,
    ).toBe(address.label);
  });

  it("menolak alamat yang tidak ada", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);

    const update = service.updateAddress(rani.id, "adr_tidak_ada", validInput);
    expect(update.ok).toBe(false);
    if (!update.ok) {
      expect(update.error.code).toBe("NOT_FOUND");
    }

    const remove = service.deleteAddress(rani.id, "adr_tidak_ada");
    expect(remove.ok).toBe(false);
    if (!remove.ok) {
      expect(remove.error.code).toBe("NOT_FOUND");
    }
  });

  it("menghapus alamat tanpa mengubah salinan alamat pada pesanan", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);
    const order = unwrap(container.repositories.orders.getAll()).find((item) =>
      item.orderCode.endsWith("-0001"),
    );

    if (!order?.pickupAddress) {
      throw new Error("Salinan alamat pesanan 0001 tidak ditemukan.");
    }

    const snapshotBefore = JSON.stringify(order.pickupAddress);
    const address = unwrap(service.listForCustomer(rani.id))[0];
    if (!address) {
      throw new Error("Alamat seed Rani tidak ditemukan.");
    }

    expect(unwrap(service.deleteAddress(rani.id, address.id))).toBeUndefined();
    expect(
      unwrap(container.repositories.addresses.getById(address.id)),
    ).toBeNull();

    const stored = unwrap(container.repositories.orders.getById(order.id));
    expect(JSON.stringify(stored?.pickupAddress)).toBe(snapshotBefore);
  });

  it("meneruskan error repository saat menulis", async () => {
    const container = await setup();
    const rani = findCustomer(container, "customer@clairwash.demo");
    const service = createAddressService(container);
    container.repositories.addresses.create = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = service.createAddress(rani.id, validInput);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
