import { describe, expect, it } from "vitest";
import { parseWeightInput } from "./number-input";

describe("number input parser", () => {
  it("menerima koma dan titik desimal", () => {
    expect(parseWeightInput("3,4")).toBe(3.4);
    expect(parseWeightInput("3.4")).toBe(3.4);
    expect(parseWeightInput(" 3,4 ")).toBe(3.4);
  });

  it("menolak masukan kosong, negatif, dan bukan angka", () => {
    expect(parseWeightInput("")).toBeNull();
    expect(parseWeightInput("   ")).toBeNull();
    expect(parseWeightInput("-2")).toBeNull();
    expect(parseWeightInput("abc")).toBeNull();
    expect(parseWeightInput("3,4,5")).toBeNull();
    expect(parseWeightInput("0")).toBeNull();
  });
});
