import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import { normalizeEmail } from "@/lib/utils/validation";
import { orderSchema, userSchema } from "./entities";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

describe("entity schemas", () => {
  it("menerima entitas seed yang valid", async () => {
    const data = await buildSeedData(seedTime);

    expect(userSchema.safeParse(data.users[0]).success).toBe(true);
    expect(orderSchema.safeParse(data.orders[0]).success).toBe(true);
  });

  it("menolak email dan kode pesanan yang tidak valid", async () => {
    const data = await buildSeedData(seedTime);

    expect(
      userSchema.safeParse({ ...data.users[0], email: "bukan-email" }).success,
    ).toBe(false);
    expect(
      orderSchema.safeParse({ ...data.orders[0], orderCode: "invalid" }).success,
    ).toBe(false);
  });

  it("menormalisasi email ke huruf kecil", () => {
    expect(normalizeEmail("  Customer@ClairWash.Demo ")).toBe(
      "customer@clairwash.demo",
    );
  });
});
