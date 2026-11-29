import { describe, expect, it } from "vitest";
import { APP_NAME } from "./config";

describe("application configuration", () => {
  it("uses the official product name", () => {
    expect(APP_NAME).toBe("ClairWash");
  });
});
