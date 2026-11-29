"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import type { PartnerProfileInput } from "@/schemas/partner";
import { createPartnerService } from "@/services/partner.service";
import type { Partner } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function usePartnerProfile(
  actorUserId: string | null,
): ServiceQueryState<Partner | null> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getForOwner(actorUserId)
        : ok<Partner | null>(null),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function usePartnerProfileMutation() {
  const service = useMemo(() => createPartnerService(), []);

  return useCallback(
    (actorUserId: string, input: PartnerProfileInput) =>
      service.updateProfile(actorUserId, input),
    [service],
  );
}
