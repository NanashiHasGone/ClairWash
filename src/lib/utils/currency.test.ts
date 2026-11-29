import { describe, expect, it } from "vitest";
import { formatRupiah } from "./currency";

describe("currency formatter", () => {
  it("memformat Rupiah sesuai id-ID", () => {
    expect(formatRupiah(38_000)).toBe("Rp38.000");
    expect(formatRupiah(2_800)).toBe("Rp2.800");
  });
});
