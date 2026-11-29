"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import type { ServiceInput } from "@/schemas/service";
import { createPartnerService } from "@/services/partner.service";
import type { LaundryService } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function usePartnerServices(
  actorUserId: string | null,
): ServiceQueryState<LaundryService[]> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.listServicesForOwner(actorUserId)
        : ok<LaundryService[]>([]),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function usePartnerServiceMutations() {
  const service = useMemo(() => createPartnerService(), []);

  const createService = useCallback(
    (actorUserId: string, input: ServiceInput) =>
      service.createService(actorUserId, input),
    [service],
  );

  const updateService = useCallback(
    (actorUserId: string, serviceId: string, input: ServiceInput) =>
      service.updateService(actorUserId, serviceId, input),
    [service],
  );

  const setServiceActive = useCallback(
    (actorUserId: string, serviceId: string, isActive: boolean) =>
      service.setServiceActive(actorUserId, serviceId, isActive),
    [service],
  );

  return { createService, updateService, setServiceActive };
}
