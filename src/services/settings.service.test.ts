import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { createContainer } from "./container";
import { createSettingsService } from "./settings.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup() {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return container;
}

describe("settings service", () => {
  it("mengembalikan tarif komisi dari repository", async () => {
    const container = await setup();
    const settings = unwrap(createSettingsService(container).get());

    expect(settings.commissionRate).toBe(10);
    expect(settings.platformName).toBe("ClairWash");
  });

  it("meneruskan error repository", async () => {
    const container = await setup();
    container.repositories.settings.getAll = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = createSettingsService(container).get();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
