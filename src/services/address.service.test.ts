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
