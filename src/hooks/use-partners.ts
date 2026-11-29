"use client";

import { useCallback, useMemo } from "react";
import { useApp } from "@/hooks/use-app";
import { useRepositoryQuery } from "@/hooks/use-repository-query";
import type { Result } from "@/lib/result";
import {
  createPartnerService,
  type PartnerDetail,
  type PartnerFilterOptions,
  type PartnerFilters,
  type PartnerSummary,
} from "@/services/partner.service";

export interface PartnerQueryState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

function usePartnerQuery<T>(load: () => Result<T>): PartnerQueryState<T> {
  const { isReady, error: appError, retry: retryApp } = useApp();
  const { result, refresh } = useRepositoryQuery(load);

  const retry = useCallback(() => {
    retryApp();
    refresh();
  }, [retryApp, refresh]);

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

export function usePartnerCatalog(
  filters: PartnerFilters,
): PartnerQueryState<PartnerSummary[]> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(() => service.list(filters), [service, filters]);
  return usePartnerQuery(load);
}

export function usePartnerFilterOptions(): PartnerQueryState<PartnerFilterOptions> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(() => service.getFilterOptions(), [service]);
  return usePartnerQuery(load);
}

export function usePartnerDetail(
  partnerId: string,
): PartnerQueryState<PartnerDetail | null> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(() => service.getDetail(partnerId), [service, partnerId]);
  return usePartnerQuery(load);
}

export function useFeaturedPartners(
  limit = 3,
): PartnerQueryState<PartnerSummary[]> {
  const service = useMemo(() => createPartnerService(), []);
  const load = useCallback(() => service.getFeatured(limit), [service, limit]);
  return usePartnerQuery(load);
}
