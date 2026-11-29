"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import type { PartnerEarningsSummary } from "@/services/pricing.service";
import {
  createPartnerService,
  type PartnerDashboardStats,
} from "@/services/partner.service";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function usePartnerDashboardStats(
  actorUserId: string | null,
): ServiceQueryState<PartnerDashboardStats> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getDashboardStats(actorUserId)
        : ok<PartnerDashboardStats>({
            newOrders: 0,
            activeOrders: 0,
            completedOrders: 0,
            grossTotal: 0,
            estimatedNet: 0,
          }),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function usePartnerEarnings(
  actorUserId: string | null,
): ServiceQueryState<PartnerEarningsSummary> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getEarningsForOwner(actorUserId)
        : ok<PartnerEarningsSummary>({
            grossTotal: 0,
            commissionTotal: 0,
            netTotal: 0,
            deliveryTotal: 0,
            completedCount: 0,
          }),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}
