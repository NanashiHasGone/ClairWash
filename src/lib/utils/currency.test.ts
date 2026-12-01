import { describe, expect, it } from "vitest";
import { formatRupiah, formatSignedRupiah } from "./currency";

describe("currency formatter", () => {
  it("memformat Rupiah sesuai id-ID", () => {
    expect(formatRupiah(38_000)).toBe("Rp38.000");
    expect(formatRupiah(2_800)).toBe("Rp2.800");
  });

  it("menampilkan tanda pada selisih harga", () => {
    expect(formatSignedRupiah(7_000)).toBe("+Rp7.000");
    expect(formatSignedRupiah(-7_000)).toBe("-Rp7.000");
    expect(formatSignedRupiah(0)).toBe("Rp0");
  });
});
