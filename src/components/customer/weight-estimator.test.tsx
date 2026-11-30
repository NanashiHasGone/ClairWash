// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { TextEncoder } from "node:util";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/data/seed";
import type { PartnerDetail } from "@/services/partner.service";
import { CheckoutForm } from "./checkout-form";

beforeAll(() => {
  if (!globalThis.TextEncoder) {
    vi.stubGlobal("TextEncoder", TextEncoder);
  }
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
});

async function renderCheckout() {
  const data = await buildSeedData(new Date("2026-11-29T09:00:00.000Z"));
  const customer = data.users.find(
    (user) => user.email === "customer@clairwash.demo",
  );
  const partner = data.partners.find(
    (item) => item.businessName === "Segar Laundry Kampus",
  );
  const services = data.services.filter(
    (item) => item.partnerId === partner?.id && item.isActive,
  );

  if (!customer || !partner || services.length === 0) {
    throw new Error("Fixture checkout tidak lengkap.");
  }

  const detail: PartnerDetail = { partner, services };

  render(
    <CheckoutForm
      detail={detail}
      addresses={data.addresses.filter(
        (address) => address.customerId === customer.id,
      )}
      commissionRate={10}
      customer={customer}
      initialServiceId={
        services.find((item) => item.name === "Wash and Iron")?.id ?? null
      }
      isPending={false}
      onError={() => undefined}
      onSubmitOrder={() => undefined}
    />,
  );

  return {
    weightField: screen.getByLabelText(/Estimasi berat \(kg\)/i) as HTMLInputElement,
  };
}

describe("kalkulator estimasi berat pada checkout", () => {
  it("mengisi kolom estimasi dari jumlah pakaian dan tetap bisa diedit", async () => {
    const { weightField } = await renderCheckout();

    fireEvent.click(screen.getByRole("button", { name: "Buka kalkulator pakaian" }));
    fireEvent.change(screen.getByLabelText("Jumlah Kaos"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah Celana panjang"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("Jumlah Handuk"), {
      target: { value: "1" },
    });

    expect(screen.getByText("1,3 kg")).toBeDefined();
    expect(
      screen.getByText(/Ini hanya perkiraan\. Berat akhir mengikuti timbangan mitra\./),
    ).toBeDefined();
    expect(
      screen.getByText(/Harga akhir mengikuti berat timbangan mitra/),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Gunakan hasil ini" }));

    await waitFor(() => expect(weightField.value).toBe("1,3"));
    expect(screen.queryByLabelText("Jumlah Kaos")).toBeNull();

    fireEvent.change(weightField, { target: { value: "4,2" } });
    expect(weightField.value).toBe("4,2");
  });

  it("membuka panel dari tombol Hitung dari jumlah pakaian", async () => {
    await renderCheckout();

    expect(screen.queryByLabelText("Jumlah Kaos")).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: /Hitung dari jumlah pakaian/i }),
    );
    expect(screen.getByLabelText("Jumlah Kaos")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByLabelText("Jumlah Kaos")).toBeNull();
  });
});
