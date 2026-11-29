import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import type { User } from "@/types/entities";
import {
  canAccessOrder,
  canAccessRole,
  canManagePartner,
  requireAdmin,
  requireCustomer,
  requirePartner,
} from "./permissions";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

async function fixtures() {
  const data = await buildSeedData(seedTime);
  const customer = data.users.find((user) => user.role === "customer");
  const otherCustomer = data.users.find(
    (user) => user.role === "customer" && user.id !== customer?.id,
  );
  const owner = data.users.find((user) => user.role === "partner");
  const otherOwner = data.users.find(
    (user) => user.role === "partner" && user.id !== owner?.id,
  );
  const admin = data.users.find((user) => user.role === "admin");
  const order = data.orders.find((item) => item.customerId === customer?.id);
  const partner = data.partners.find((item) => item.ownerId === owner?.id);

  if (
    !customer ||
    !otherCustomer ||
    !owner ||
    !otherOwner ||
    !admin ||
    !order ||
    !partner
  ) {
    throw new Error("Fixture permissions tidak lengkap.");
  }

  return { customer, otherCustomer, owner, otherOwner, admin, order, partner };
}

function inactive(user: User): User {
  return { ...user, status: "inactive" };
}

describe("permissions", () => {
  it("menerima hanya peran yang sesuai", async () => {
    const { customer, owner, admin } = await fixtures();

    expect(requireCustomer(customer)).toBe(true);
    expect(requireCustomer(owner)).toBe(false);
    expect(requirePartner(owner)).toBe(true);
    expect(requirePartner(admin)).toBe(false);
    expect(requireAdmin(admin)).toBe(true);
    expect(requireAdmin(customer)).toBe(false);
    expect(requireCustomer(null)).toBe(false);
    expect(requireAdmin(inactive(admin))).toBe(false);
    expect(canAccessRole(owner, ["admin", "partner"])).toBe(true);
    expect(canAccessRole(owner, "customer")).toBe(false);
    expect(canAccessRole(null, "partner")).toBe(false);
  });

  it("membatasi akses pesanan per pelanggan", async () => {
    const { customer, otherCustomer, order } = await fixtures();

    expect(canAccessOrder(customer, order)).toBe(true);
    expect(canAccessOrder(otherCustomer, order)).toBe(false);
  });

  it("membatasi akses pesanan per mitra", async () => {
    const { owner, otherOwner, order, partner } = await fixtures();

    expect(canAccessOrder(owner, order, partner.ownerId)).toBe(true);
    expect(canAccessOrder(otherOwner, order, partner.ownerId)).toBe(false);
    expect(canAccessOrder(owner, order)).toBe(false);
  });

  it("memberi admin akses ke semua pesanan", async () => {
    const { admin, customer, order } = await fixtures();

    expect(canAccessOrder(admin, order)).toBe(true);
    expect(canAccessOrder(inactive(admin), order)).toBe(false);
    expect(canAccessOrder(null, order, customer.id)).toBe(false);
  });

  it("membatasi pengelolaan usaha kepada pemilik mitra aktif", async () => {
    const { customer, owner, otherOwner, partner, admin } = await fixtures();

    expect(canManagePartner(owner, partner)).toBe(true);
    expect(canManagePartner(otherOwner, partner)).toBe(false);
    expect(canManagePartner(inactive(owner), partner)).toBe(false);
    expect(canManagePartner(customer, partner)).toBe(false);
    expect(canManagePartner(admin, partner)).toBe(false);
    expect(canManagePartner(owner, null)).toBe(false);
  });
});
