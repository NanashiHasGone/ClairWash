import { describe, expect, it } from "vitest";
import {
  formatDateTime,
  jakartaIso,
  jakartaParts,
  nowIso,
  parseJakartaDateTimeInput,
} from "./date";

const now = new Date("2026-11-29T09:00:00.000Z");

describe("date utilities", () => {
  it("menyimpan ISO 8601 UTC", () => {
    expect(nowIso(now)).toBe("2026-11-29T09:00:00.000Z");
  });

  it("membangun jadwal H+1 pukul 10:00 WIB", () => {
    const scheduledAt = jakartaIso(jakartaParts(now), 1, 10);

    expect(scheduledAt).toBe("2026-11-30T03:00:00.000Z");
    expect(formatDateTime(scheduledAt)).toContain("30 Nov 2026");
    expect(formatDateTime(scheduledAt)).toContain("10.00");
  });

  it("mengubah input datetime-local menjadi ISO Jakarta", () => {
    expect(parseJakartaDateTimeInput("2026-11-30T10:00")).toBe(
      "2026-11-30T03:00:00.000Z",
    );
  });

  it("menolak input datetime-local tidak valid", () => {
    expect(parseJakartaDateTimeInput("2026-02-30T10:00")).toBeNull();
    expect(parseJakartaDateTimeInput("30/11/2026 10:00")).toBeNull();
    expect(parseJakartaDateTimeInput("")).toBeNull();
  });
});
