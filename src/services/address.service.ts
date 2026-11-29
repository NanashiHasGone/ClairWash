import { createError } from "@/lib/errors";
import { ok, type Result } from "@/lib/result";
import { z } from "zod";
import { createDefaultContainer, type ServiceContainer } from "./container";
import type { Address } from "@/types/entities";

const customerIdSchema = z.string().trim().min(1);

export interface AddressService {
  listForCustomer(customerId: string): Result<Address[]>;
}

export function createAddressService(
  container: ServiceContainer = createDefaultContainer(),
): AddressService {
  return {
    listForCustomer(customerId: string): Result<Address[]> {
      const parsedId = customerIdSchema.safeParse(customerId);

      if (!parsedId.success) {
        return {
          ok: false,
          error: createError("VALIDATION_FAILED", "Pelanggan tidak valid."),
        };
      }

      const customerResult = container.repositories.users.getById(parsedId.data);

      if (!customerResult.ok) {
        return { ok: false, error: customerResult.error };
      }

      const customer = customerResult.value;

      if (!customer) {
        return {
          ok: false,
          error: createError("NOT_FOUND", "Pelanggan tidak ditemukan."),
        };
      }

      if (customer.role !== "customer") {
        return {
          ok: false,
          error: createError(
            "FORBIDDEN",
            "Hanya pelanggan yang memiliki alamat.",
          ),
        };
      }

      const addressesResult = container.repositories.addresses.getAll();

      if (!addressesResult.ok) {
        return { ok: false, error: addressesResult.error };
      }

      return ok(
        addressesResult.value.filter(
          (address) => address.customerId === parsedId.data,
        ),
      );
    },
  };
}
