"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import {
  createAdminService,
  type AdminCustomerRow,
  type AdminDashboardStats,
  type AdminPartnerRow,
  type AdminPaymentOverview,
} from "@/services/admin.service";
import type { AdminSettingsInput } from "@/schemas/admin";
import type { CustomerOrderDetail } from "@/services/order.service";
import type { Order, PlatformSettings } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function useAdminDashboardStats(
  actorUserId: string | null,
): ServiceQueryState<AdminDashboardStats> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getDashboardStats(actorUserId)
        : ok<AdminDashboardStats>({
            totalOrders: 0,
            activeOrders: 0,
            completedOrders: 0,
            awaitingApprovalOrders: 0,
            totalTransactionValue: 0,
            commissionTotal: 0,
            partnerNetTotal: 0,
            deliveryTotal: 0,
          }),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminOrders(
  actorUserId: string | null,
): ServiceQueryState<Order[]> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () => (actorUserId ? service.listOrders(actorUserId) : ok<Order[]>([])),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminOrderDetail(
  orderId: string,
  actorUserId: string | null,
): ServiceQueryState<CustomerOrderDetail | null> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getOrderDetail(orderId, actorUserId)
        : ok<CustomerOrderDetail | null>(null),
    [actorUserId, orderId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminPartners(
  actorUserId: string | null,
): ServiceQueryState<AdminPartnerRow[]> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId ? service.listPartners(actorUserId) : ok<AdminPartnerRow[]>([]),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminCustomers(
  actorUserId: string | null,
): ServiceQueryState<AdminCustomerRow[]> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId ? service.listCustomers(actorUserId) : ok<AdminCustomerRow[]>([]),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminPaymentOverview(
  actorUserId: string | null,
): ServiceQueryState<AdminPaymentOverview> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getPaymentOverview(actorUserId)
        : ok<AdminPaymentOverview>({
            rows: [],
            paidCount: 0,
            unpaidCount: 0,
            refundedCount: 0,
            failedCount: 0,
            commissionTotal: 0,
          }),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminSettings(
  actorUserId: string | null,
): ServiceQueryState<PlatformSettings | null> {
  const service = useMemo(() => createAdminService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getSettings(actorUserId)
        : ok<PlatformSettings | null>(null),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function useAdminMutations() {
  const service = useMemo(() => createAdminService(), []);

  return useMemo(
    () => ({
      setPartnerActive: (actorUserId: string, partnerId: string, isActive: boolean) =>
        service.setPartnerActive(actorUserId, partnerId, isActive),
      setUserActive: (actorUserId: string, userId: string, isActive: boolean) =>
        service.setUserActive(actorUserId, userId, isActive),
      markPaymentPaid: (actorUserId: string, paymentId: string) =>
        service.markPaymentPaid(actorUserId, paymentId),
      updateSettings: (actorUserId: string, input: AdminSettingsInput) =>
        service.updateSettings(actorUserId, input),
    }),
    [service],
  );
}
