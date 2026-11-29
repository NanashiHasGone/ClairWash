"use client";

import { useCallback, useMemo } from "react";
import { useApp } from "@/hooks/use-app";
import { useRepositoryQuery } from "@/hooks/use-repository-query";
import { usePartnerDetail } from "@/hooks/use-partners";
import { ok, type Result } from "@/lib/result";
import { createAddressService } from "@/services/address.service";
import {
  createOrderService,
  getOrderForCustomer,
  type CreateOrderInput,
  type CreateOrderResult,
} from "@/services/order.service";
import {
  createPaymentService,
  type SimulatePaymentResult,
} from "@/services/payment.service";
import { createSettingsService } from "@/services/settings.service";
import type {
  Address,
  Order,
  Payment,
  PlatformSettings,
} from "@/types/entities";

export interface CheckoutQueryState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

function useServiceQuery<T>(
  load: () => Result<T>,
  disabled = false,
): CheckoutQueryState<T> {
  const { isReady, error: appError, retry: retryApp } = useApp();
  const { result, refresh } = useRepositoryQuery(load);
  const retry = useCallback(() => {
    retryApp();
    refresh();
  }, [retryApp, refresh]);

  if (disabled) {
    return { data: null, isLoading: true, error: null, retry };
  }

  if (!isReady) {
    return { data: null, isLoading: true, error: null, retry };
  }

  if (appError) {
    return { data: null, isLoading: false, error: appError, retry };
  }

  if (!result.ok) {
    return { data: null, isLoading: false, error: result.error.message, retry };
  }

  return { data: result.value, isLoading: false, error: null, retry };
}

export function useCustomerAddresses(
  customerId: string | null,
): CheckoutQueryState<Address[]> {
  const service = useMemo(() => createAddressService(), []);
  const load = useCallback(
    () => (customerId ? service.listForCustomer(customerId) : ok<Address[]>([])),
    [customerId, service],
  );

  return useServiceQuery(load, !customerId);
}

export function usePlatformSettings(): CheckoutQueryState<PlatformSettings> {
  const service = useMemo(() => createSettingsService(), []);
  const load = useCallback(() => service.get(), [service]);
  return useServiceQuery(load);
}

export interface CheckoutContext {
  partnerDetail: ReturnType<typeof usePartnerDetail>["data"];
  addresses: Address[];
  commissionRate: number;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useCheckoutContext(
  partnerId: string,
  customerId: string | null,
): CheckoutContext {
  const detail = usePartnerDetail(partnerId);
  const addresses = useCustomerAddresses(customerId);
  const settings = usePlatformSettings();

  const retry = useCallback(() => {
    detail.retry();
    addresses.retry();
    settings.retry();
  }, [addresses, detail, settings]);

  return {
    partnerDetail: detail.data,
    addresses: addresses.data ?? [],
    commissionRate: settings.data?.commissionRate ?? 0,
    isLoading: detail.isLoading || addresses.isLoading || settings.isLoading,
    error: detail.error ?? addresses.error ?? settings.error,
    retry,
  };
}

export function useCreateOrder() {
  const service = useMemo(() => createOrderService(), []);
  return useCallback(
    (input: CreateOrderInput): Result<CreateOrderResult> =>
      service.createOrder(input),
    [service],
  );
}

export function usePaymentForOrder(
  orderId: string,
  enabled: boolean,
): CheckoutQueryState<Payment | null> {
  const service = useMemo(() => createPaymentService(), []);
  const load = useCallback(
    () => service.getForOrder(orderId),
    [orderId, service],
  );
  return useServiceQuery(load, !enabled);
}

export function usePaymentSimulation() {
  const service = useMemo(() => createPaymentService(), []);
  return useCallback(
    (orderId: string): Result<SimulatePaymentResult> =>
      service.simulateDigitalPayment(orderId),
    [service],
  );
}

export function useOrderForCustomer(
  orderId: string,
  customerId: string | null,
): CheckoutQueryState<Order | null> {
  const load = useCallback(
    () =>
      customerId
        ? getOrderForCustomer(orderId, customerId)
        : ok<Order | null>(null),
    [customerId, orderId],
  );

  return useServiceQuery(load, !customerId);
}
