import { describe, expect, it } from "vitest";
import {
  DEMO_ACCOUNTS,
  getDemoAccount,
} from "@/lib/auth/demo-accounts";
import { DEMO_PASSWORD } from "@/lib/auth/password";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { SESSION_KEY } from "@/lib/storage/storage-keys";
import type { Session } from "@/types/entities";
import { seedIfNeeded } from "@/data/seed";
import { createContainer } from "./container";
import { createAuthService } from "./auth.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup() {
  const dataAdapter = createMemoryStorageAdapter();
  const container = createContainer(dataAdapter);
  const sessionAdapter = createMemoryStorageAdapter();
  const service = createAuthService(container, sessionAdapter);

  unwrap(await seedIfNeeded(container, { now: seedTime }));

  return { container, sessionAdapter, service };
}

describe("auth service", () => {
  it("mengizinkan semua akun demo login ke peran yang benar", async () => {
    const { service } = await setup();

    for (const account of DEMO_ACCOUNTS) {
      const result = await service.login({
        email: account.email,
        password: DEMO_PASSWORD,
      });

      expect(unwrap(result).role).toBe(account.role);
    }
  });

  it("menolak kata sandi salah", async () => {
    const { service } = await setup();
    const result = await service.login({
      email: getDemoAccount("customer").email,
      password: "salah1234",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toBe("Email atau kata sandi tidak sesuai.");
    }
  });

  it("menerima email dengan huruf besar", async () => {
    const { service } = await setup();
    const result = await service.login({
      email: getDemoAccount("partner-a").email.toUpperCase(),
      password: DEMO_PASSWORD,
    });

    expect(unwrap(result).role).toBe("partner");
  });

  it("menolak akun nonaktif dengan pesan jelas", async () => {
    const { container, service } = await setup();
    const user = unwrap(container.repositories.users.getAll()).find(
      (item) => item.email === getDemoAccount("customer2").email,
    );

    if (!user) {
      throw new Error("Akun customer2 tidak ditemukan.");
    }

    expect(
      container.repositories.users.update({ ...user, status: "inactive" }).ok,
    ).toBe(true);

    const result = await service.login({
      email: user.email,
      password: DEMO_PASSWORD,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("FORBIDDEN");
      expect(result.error.message).toContain("tidak aktif");
    }
  });

  it("menyimpan registrasi customer dan dapat login ulang", async () => {
    const { container, service } = await setup();
    const input = {
      fullName: "Pelanggan Baru",
      email: "pelanggan.baru@clairwash.demo",
      phone: "081299990000",
      password: "rahasia123",
      confirmPassword: "rahasia123",
    };

    const registered = await service.registerCustomer(input);
    const registeredUser = unwrap(registered);

    expect(registeredUser.role).toBe("customer");

    const credentials = unwrap(container.repositories.credentials.getAll());
    const credential = credentials.find(
      (item) => item.userId === registeredUser.id,
    );

    expect(credential?.passwordHash).not.toBe(input.password);
    expect(credential?.passwordHash).toMatch(/^[a-f0-9]{64}$/);

    const login = await service.login({
      email: input.email,
      password: input.password,
    });

    expect(unwrap(login).fullName).toBe(input.fullName);
  });

  it("menolak registrasi dengan email duplikat", async () => {
    const { service } = await setup();
    const result = await service.registerCustomer({
      fullName: "Duplikat",
      email: getDemoAccount("admin").email,
      phone: "081288880000",
      password: "rahasia123",
      confirmPassword: "rahasia123",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("CONFLICT");
    }
  });

  it("logout menghapus session tetapi tidak menghapus data bisnis", async () => {
    const { container, sessionAdapter, service } = await setup();

    unwrap(
      await service.login({
        email: getDemoAccount("customer").email,
        password: DEMO_PASSWORD,
      }),
    );
    expect(unwrap(sessionAdapter.read<Session>(SESSION_KEY))).not.toBeNull();

    const ordersBefore = unwrap(container.repositories.orders.getAll()).length;
    expect(service.logout().ok).toBe(true);
    expect(unwrap(sessionAdapter.read<Session>(SESSION_KEY))).toBeNull();
    expect(unwrap(container.repositories.orders.getAll()).length).toBe(
      ordersBefore,
    );
    expect(unwrap(await service.getCurrentUser())).toBeNull();
  });

  it("mengambil pengguna saat ini dari session", async () => {
    const { service } = await setup();
    const account = getDemoAccount("admin");

    expect(unwrap(await service.getCurrentUser())).toBeNull();

    const loggedIn = unwrap(
      await service.login({ email: account.email, password: DEMO_PASSWORD }),
    );

    expect(unwrap(await service.getCurrentUser())?.id).toBe(loggedIn.id);
  });
});

describe("customer profile", () => {
  function findUserByEmail(
    container: Awaited<ReturnType<typeof setup>>["container"],
    email: string,
  ) {
    const user = unwrap(container.repositories.users.getAll()).find(
      (item) => item.email === email,
    );
    if (!user) {
      throw new Error(`Pengguna ${email} tidak ditemukan.`);
    }
    return user;
  }

  it("mengubah nama dan telepon tanpa mengubah email, id, dan peran", async () => {
    const { container, service } = await setup();
    const rani = findUserByEmail(container, getDemoAccount("customer").email);

    const result = service.updateCustomerProfile(rani.id, {
      fullName: "Rani Pratiwi Update",
      phone: "081299990001",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.fullName).toBe("Rani Pratiwi Update");
      expect(result.value.phone).toBe("081299990001");
      expect(result.value.email).toBe(rani.email);
      expect(result.value.id).toBe(rani.id);
      expect(result.value.role).toBe("customer");
    }

    const stored = unwrap(container.repositories.users.getById(rani.id));
    expect(stored?.fullName).toBe("Rani Pratiwi Update");
    expect(stored?.phone).toBe("081299990001");

    const orders = unwrap(container.repositories.orders.getAll()).filter(
      (order) => order.customerId === rani.id,
    );
    expect(orders.length).toBeGreaterThan(0);
    expect(
      orders.every(
        (order) =>
          order.customerNameSnapshot === "Rani Pratiwi Update" &&
          order.customerPhoneSnapshot === "081299990001",
      ),
    ).toBe(true);
  });

  it("menolak nama dan telepon yang terlalu pendek", async () => {
    const { container, service } = await setup();
    const rani = findUserByEmail(container, getDemoAccount("customer").email);

    const shortName = service.updateCustomerProfile(rani.id, {
      fullName: "R",
      phone: "081299990001",
    });
    expect(shortName.ok).toBe(false);
    if (!shortName.ok) {
      expect(shortName.error.code).toBe("VALIDATION_FAILED");
      expect(shortName.error.message).toContain("Nama");
    }

    const shortPhone = service.updateCustomerProfile(rani.id, {
      fullName: "Rani Pratiwi",
      phone: "123",
    });
    expect(shortPhone.ok).toBe(false);
    if (!shortPhone.ok) {
      expect(shortPhone.error.message).toContain("telepon");
    }
  });

  it("menolak pengguna tidak ada dan akun bukan pelanggan", async () => {
    const { container, service } = await setup();
    const admin = findUserByEmail(container, getDemoAccount("admin").email);

    const missing = service.updateCustomerProfile("usr_tidak_ada", {
      fullName: "Nama Baru",
      phone: "081299990001",
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.code).toBe("NOT_FOUND");
    }

    const wrongRole = service.updateCustomerProfile(admin.id, {
      fullName: "Nama Baru",
      phone: "081299990001",
    });
    expect(wrongRole.ok).toBe(false);
    if (!wrongRole.ok) {
      expect(wrongRole.error.code).toBe("FORBIDDEN");
    }
  });

  it("menolak pelanggan yang tidak aktif", async () => {
    const { container, service } = await setup();
    const rani = findUserByEmail(container, getDemoAccount("customer").email);
    unwrap(
      container.repositories.users.update({ ...rani, status: "inactive" }),
    );

    const result = service.updateCustomerProfile(rani.id, {
      fullName: "Nama Baru",
      phone: "081299990001",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("FORBIDDEN");
    }
  });

  it("meneruskan error repository saat menyimpan profil", async () => {
    const { container, service } = await setup();
    const rani = findUserByEmail(container, getDemoAccount("customer").email);
    container.repositories.users.update = () => err(createError("STORAGE_CORRUPT"));

    const result = service.updateCustomerProfile(rani.id, {
      fullName: "Nama Baru",
      phone: "081299990001",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
