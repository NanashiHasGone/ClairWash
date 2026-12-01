"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { createAdminService } from "@/services/admin.service";
import { useSession } from "./use-session";

function forbidden(): Result<never, AppError> {
  return err(createError("FORBIDDEN", "Sesi admin tidak ditemukan."));
}

export function useAdminDataTools() {
  const service = useMemo(() => createAdminService(), []);
  const { user, signOut } = useSession();
  const router = useRouter();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const [isBusy, setIsBusy] = useState(false);

  const endAdminSession = useCallback(() => {
    signOut();
    router.push("/login?next=/admin/settings");
  }, [router, signOut]);

  const exportJson = useCallback((): Result<void, AppError> => {
    if (!actorUserId) {
      return forbidden();
    }

    const result = service.exportData(actorUserId);

    if (!result.ok) {
      return err(result.error);
    }

    const blob = new Blob([JSON.stringify(result.value, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `clairwash-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    return ok(undefined);
  }, [actorUserId, service]);

  const importJson = useCallback(
    async (file: File): Promise<Result<boolean, AppError>> => {
      if (!actorUserId) {
        return forbidden();
      }

      setIsBusy(true);

      try {
        const json = await file.text();
        const result = service.importData(actorUserId, json);

        if (!result.ok) {
          return err(result.error);
        }

        endAdminSession();
        return ok(true);
      } finally {
        setIsBusy(false);
      }
    },
    [actorUserId, endAdminSession, service],
  );

  const resetDemoData = useCallback(async (): Promise<Result<boolean, AppError>> => {
    if (!actorUserId) {
      return forbidden();
    }

    setIsBusy(true);

    try {
      const result = await service.resetDemoData(actorUserId);

      if (!result.ok) {
        return err(result.error);
      }

      endAdminSession();
      return ok(result.value);
    } finally {
      setIsBusy(false);
    }
  }, [actorUserId, endAdminSession, service]);

  const restoreSeedIfNeeded = useCallback(
    async (): Promise<Result<boolean, AppError>> => {
      if (!actorUserId) {
        return forbidden();
      }

      setIsBusy(true);

      try {
        return await service.restoreSeedIfNeeded(actorUserId);
      } finally {
        setIsBusy(false);
      }
    },
    [actorUserId, service],
  );

  return {
    isBusy,
    exportJson,
    importJson,
    resetDemoData,
    restoreSeedIfNeeded,
  };
}
