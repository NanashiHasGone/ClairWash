// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import { buildWeightAdjustmentPreview } from "@/services/order.service";
import type { OrderAction } from "@/services/order.service";
import { WeightAdjustmentCard } from "./weight-adjustment-card";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

const recordWeightAction: OrderAction = {
  type: "record_weight",
  kind: "service",
  to: "awaiting_customer_approval",
  label: "Catat Berat Aktual",
  requiresNote: false,
};

beforeAll(() => {
  if (!globalThis.TextEncoder) {
    vi.stubGlobal("TextEncoder", TextEncoder);
  }
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
});

async function renderCard(weightInput: string) {
  const data = await buildSeedData(seedTime);
  const order = data.orders.find((item) => item.orderCode.endsWith("0001"));

  if (!order) {
    throw new Error("Fixture pesanan tidak ditemukan.");
  }

  const result = buildWeightAdjustmentPreview(order, weightInput);

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  const onChange = vi.fn();
  const onSubmit = vi.fn();

  render(
    <WeightAdjustmentCard
      order={order}
      action={recordWeightAction}
      weightInput={weightInput}
      preview={result.value}
      error={null}
      isSubmitting={false}
      onChange={onChange}
      onSubmit={onSubmit}
    />,
  );

  return { onChange, onSubmit };
}

describe("kartu catat berat timbangan mitra", () => {
  it("menampilkan hasil diterapkan otomatis untuk 3,9 kg", async () => {
    await renderCard("3,9");

    expect(screen.getByLabelText(/Berat timbangan \(kg\)/i)).toBeDefined();
    expect(screen.getByText(/Diterapkan otomatis/)).toBeDefined();
    expect(screen.getByText("Rp38.000")).toBeDefined();
    expect(screen.getByText("Rp0")).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Catat Berat Aktual" }),
    ).toBeDefined();
  });

  it("menampilkan status menunggu persetujuan dan kekurangan untuk 4,5 kg", async () => {
    const { onChange, onSubmit } = await renderCard("4,5");

    expect(
      screen.getByText(/Menunggu persetujuan pelanggan/),
    ).toBeDefined();
    expect(screen.getByText("Rp45.000")).toBeDefined();
    expect(screen.getByText("+Rp7.000")).toBeDefined();

    fireEvent.change(screen.getByLabelText(/Berat timbangan \(kg\)/i), {
      target: { value: "4,2" },
    });
    expect(onChange).toHaveBeenCalledWith("4,2");

    fireEvent.click(screen.getByRole("button", { name: "Catat Berat Aktual" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
