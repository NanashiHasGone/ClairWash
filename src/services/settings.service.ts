import { createError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import type { PlatformSettings } from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

export interface SettingsService {
  get(): Result<PlatformSettings>;
}

export function createSettingsService(
  container: ServiceContainer = createDefaultContainer(),
): SettingsService {
  return {
    get(): Result<PlatformSettings> {
      const result = container.repositories.settings.getAll();

      if (!result.ok) {
        return err(result.error);
      }

      const settings = result.value[0];

      if (!settings) {
        return err(
          createError("NOT_FOUND", "Pengaturan platform tidak ditemukan."),
        );
      }

      return ok(settings);
    },
  };
}
