"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import type { AddressInput } from "@/schemas/address";
import { createAddressService } from "@/services/address.service";
import type { Address } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function useAddressBook(
  customerId: string | null,
): ServiceQueryState<Address[]> {
  const service = useMemo(() => createAddressService(), []);
  const load = useCallback(
    () => (customerId ? service.listForCustomer(customerId) : ok<Address[]>([])),
    [customerId, service],
  );

  return useServiceQuery(load, !customerId);
}

export function useAddressMutations() {
  const service = useMemo(() => createAddressService(), []);

  const createAddress = useCallback(
    (customerId: string, input: AddressInput) =>
      service.createAddress(customerId, input),
    [service],
  );

  const updateAddress = useCallback(
    (customerId: string, addressId: string, input: AddressInput) =>
      service.updateAddress(customerId, addressId, input),
    [service],
  );

  const deleteAddress = useCallback(
    (customerId: string, addressId: string) =>
      service.deleteAddress(customerId, addressId),
    [service],
  );

  return { createAddress, updateAddress, deleteAddress };
}
