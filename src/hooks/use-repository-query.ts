"use client";

import { useCallback, useEffect, useState } from "react";
import type { Result } from "@/lib/result";
import { subscribeToDataChanges } from "@/services/data-events.service";

export function useRepositoryQuery<T>(load: () => Result<T>) {
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  useEffect(() => subscribeToDataChanges(refresh), [refresh]);

  return { result: load(), revision, refresh };
}
