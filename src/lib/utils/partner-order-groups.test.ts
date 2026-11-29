import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/data/seed";
import {
  countPartnerOrdersByGroup,
  groupPartnerOrders,
} from "./partner-order-groups";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

describe("partner order groups", () => {
  it("mengelompokkan seluruh status seed tanpa kehilangan pesanan", async () => {
    const data = await buildSeedData(seedTime);
    const grouped = groupPartnerOrders(data.orders);
    const counts = countPartnerOrdersByGroup(data.orders);
    const groupedCount = Object.values(grouped).reduce(
      (total, orders) => total + orders.length,
      0,
    );

    expect(groupedCount).toBe(data.orders.length);
    expect(counts.completed).toBe(1);
    expect(counts.closed).toBe(1);
    expect(counts.new).toBe(1);
    expect(counts.processing).toBe(1);
    expect(counts.ready).toBe(1);
  });
});
