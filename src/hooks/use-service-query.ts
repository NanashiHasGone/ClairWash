"use client";

import { useCallback } from "react";
import { useApp } from "@/hooks/use-app";
import { useRepositoryQuery } from "@/hooks/use-repository-query";
import type { Result } from "@/lib/result";

export interface ServiceQueryState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useServiceQuery<T>(
  load: () => Result<T>,
  disabled = false,
): ServiceQueryState<T> {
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
