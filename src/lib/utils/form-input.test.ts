import { describe, expect, it } from "vitest";
import { parseBooleanInput, parseNumericInput } from "./form-input";

describe("form input parsers", () => {
  it("menerima boolean dari reset dan string dari select", () => {
    expect(parseBooleanInput(true)).toBe(true);
    expect(parseBooleanInput(false)).toBe(false);
    expect(parseBooleanInput("true")).toBe(true);
    expect(parseBooleanInput("false")).toBe(false);
  });

  it("menerima angka dari reset dan desimal koma maupun titik", () => {
    expect(parseNumericInput(3.4)).toBe(3.4);
    expect(parseNumericInput("3,4")).toBe(3.4);
    expect(parseNumericInput("3.4")).toBe(3.4);
    expect(Number.isNaN(parseNumericInput(""))).toBe(true);
  });
});
