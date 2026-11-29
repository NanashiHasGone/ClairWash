"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import {
  createOrderService,
  type CustomerOrderDetail,
  type TransitionOrderInput,
} from "@/services/order.service";
import type { Order } from "@/types/entities";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

export function useCustomerOrders(
  customerId: string | null,
): ServiceQueryState<Order[]> {
  const service = useMemo(() => createOrderService(), []);
  const load = useCallback(
    () => (customerId ? service.listOrdersForCustomer(customerId) : ok<Order[]>([])),
    [customerId, service],
  );

  return useServiceQuery(load, !customerId);
}

export function useCustomerOrderDetail(
  orderId: string,
  customerId: string | null,
): ServiceQueryState<CustomerOrderDetail | null> {
  const service = useMemo(() => createOrderService(), []);
  const load = useCallback(
    () =>
      customerId
        ? service.getOrderDetailForCustomer(orderId, customerId)
        : ok<CustomerOrderDetail | null>(null),
    [customerId, orderId, service],
  );

  return useServiceQuery(load, !customerId);
}

export function useOrderTransition() {
  const service = useMemo(() => createOrderService(), []);

  return useCallback(
    (input: TransitionOrderInput) => service.transitionOrder(input),
    [service],
  );
}
