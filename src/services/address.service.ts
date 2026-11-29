import { z, type ZodError } from "zod";
import { createError, type AppError } from "@/lib/errors";
import { ok, type Result } from "@/lib/result";
import {
  addressIdSchema,
  addressInputSchema,
  type AddressInput,
} from "@/schemas/address";
import { createId } from "@/lib/utils/id";
import type { Address, User } from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

const customerIdSchema = z.string().trim().min(1);

function validationError(error: ZodError): AppError {
  return createError(
    "VALIDATION_FAILED",
    error.issues[0]?.message ?? "Data alamat tidak valid.",
  );
}

export interface AddressService {
  listForCustomer(customerId: string): Result<Address[]>;
  createAddress(customerId: string, input: AddressInput): Result<Address>;
  updateAddress(
    customerId: string,
    addressId: string,
    input: AddressInput,
  ): Result<Address>;
  deleteAddress(customerId: string, addressId: string): Result<void>;
}

export function createAddressService(
  container: ServiceContainer = createDefaultContainer(),
): AddressService {
  function resolveCustomer(rawCustomerId: string): Result<User> {
    const parsedId = customerIdSchema.safeParse(rawCustomerId);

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

    if (customer.role !== "customer" || customer.status !== "active") {
      return {
        ok: false,
        error: createError(
          "FORBIDDEN",
          "Hanya pelanggan aktif yang memiliki alamat.",
        ),
      };
    }

    return ok(customer);
  }

  function resolveOwnedAddress(
    customer: User,
    rawAddressId: string,
  ): Result<Address> {
    const parsedId = addressIdSchema.safeParse(rawAddressId);

    if (!parsedId.success) {
      return { ok: false, error: validationError(parsedId.error) };
    }

    const addressResult = container.repositories.addresses.getById(
      parsedId.data,
    );

    if (!addressResult.ok) {
      return { ok: false, error: addressResult.error };
    }

    const address = addressResult.value;

    if (!address) {
      return {
        ok: false,
        error: createError("NOT_FOUND", "Alamat tidak ditemukan."),
      };
    }

    if (address.customerId !== customer.id) {
      return {
        ok: false,
        error: createError("FORBIDDEN", "Alamat ini bukan milik Anda."),
      };
    }

    return ok(address);
  }

  return {
    listForCustomer(customerId: string): Result<Address[]> {
      const customer = resolveCustomer(customerId);

      if (!customer.ok) {
        return { ok: false, error: customer.error };
      }

      const addressesResult = container.repositories.addresses.getAll();

      if (!addressesResult.ok) {
        return { ok: false, error: addressesResult.error };
      }

      return ok(
        addressesResult.value.filter(
          (address) => address.customerId === customer.value.id,
        ),
      );
    },

    createAddress(customerId: string, input: AddressInput): Result<Address> {
      const customer = resolveCustomer(customerId);

      if (!customer.ok) {
        return { ok: false, error: customer.error };
      }

      const parsed = addressInputSchema.safeParse(input);

      if (!parsed.success) {
        return { ok: false, error: validationError(parsed.error) };
      }

      const address: Address = {
        id: createId("adr_"),
        customerId: customer.value.id,
        ...parsed.data,
      };

      return container.repositories.addresses.create(address);
    },

    updateAddress(
      customerId: string,
      addressId: string,
      input: AddressInput,
    ): Result<Address> {
      const customer = resolveCustomer(customerId);

      if (!customer.ok) {
        return { ok: false, error: customer.error };
      }

      const address = resolveOwnedAddress(customer.value, addressId);

      if (!address.ok) {
        return { ok: false, error: address.error };
      }

      const parsed = addressInputSchema.safeParse(input);

      if (!parsed.success) {
        return { ok: false, error: validationError(parsed.error) };
      }

      return container.repositories.addresses.update({
        ...address.value,
        ...parsed.data,
      });
    },

    deleteAddress(customerId: string, addressId: string): Result<void> {
      const customer = resolveCustomer(customerId);

      if (!customer.ok) {
        return { ok: false, error: customer.error };
      }

      const address = resolveOwnedAddress(customer.value, addressId);

      if (!address.ok) {
        return { ok: false, error: address.error };
      }

      return container.repositories.addresses.remove(address.value.id);
    },
  };
}
