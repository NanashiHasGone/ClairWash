"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import type { CustomerOrderDetail } from "@/services/order.service";
import { createOrderService } from "@/services/order.service";
import type { Order } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function usePartnerOrders(
  actorUserId: string | null,
): ServiceQueryState<Order[]> {
  const service = useMemo(() => createOrderService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.listOrdersForPartner(actorUserId)
        : ok<Order[]>([]),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function usePartnerCompletedOrders(
  actorUserId: string | null,
): ServiceQueryState<Order[]> {
  const service = useMemo(() => createOrderService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.listCompletedOrdersForPartner(actorUserId)
        : ok<Order[]>([]),
    [actorUserId, service],
  );

  return useServiceQuery(load, !actorUserId);
}

export function usePartnerOrderDetail(
  orderId: string,
  actorUserId: string | null,
): ServiceQueryState<CustomerOrderDetail | null> {
  const service = useMemo(() => createOrderService(), []);
  const load = useCallback(
    () =>
      actorUserId
        ? service.getOrderDetailForPartner(orderId, actorUserId)
        : ok<CustomerOrderDetail | null>(null),
    [actorUserId, orderId, service],
  );

  return useServiceQuery(load, !actorUserId);
}
