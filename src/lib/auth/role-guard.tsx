"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { dashboardPaths } from "@/lib/constants/dashboard-navigation";
import type { Role } from "@/types/entities";
import { canAccessRole } from "./permissions";

interface RoleGuardProps {
  allow: Role | readonly Role[];
  children: ReactNode;
}

export function RoleGuard({ allow, children }: RoleGuardProps) {
  const { user, isReady } = useSession();
  const { showToast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const roles = useMemo(
    () => (Array.isArray(allow) ? allow : [allow]),
    [allow],
  );

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (!user) {
      const params = new URLSearchParams({ next: pathname });
      router.replace(`/login?${params.toString()}`);
      return;
    }

    if (canAccessRole(user, roles)) {
      return;
    }

    showToast(
      "Akses ditolak. Anda diarahkan ke dashboard sesuai peran Anda.",
      "error",
    );

    if (pathname !== dashboardPaths[user.role]) {
      router.replace(dashboardPaths[user.role]);
    }
  }, [isReady, pathname, roles, router, showToast, user]);

  if (!isReady || !user || !canAccessRole(user, roles)) {
    return (
      <div
        className="flex min-h-[40vh] items-center justify-center px-4"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-body">Memeriksa akses...</p>
      </div>
    );
  }

  return <>{children}</>;
}
