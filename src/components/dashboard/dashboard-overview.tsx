"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { dashboardNavigationByRole } from "@/lib/constants/dashboard-navigation";
import { ROLE_LABELS } from "@/lib/constants/roles";
import type { Role } from "@/types/entities";

interface DashboardOverviewProps {
  role: Role;
  title: string;
  description: string;
}

export function DashboardOverview({
  role,
  title,
  description,
}: DashboardOverviewProps) {
  const { user } = useSession();

  if (!user) {
    return null;
  }

  const shortcuts = dashboardNavigationByRole[role];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary-600">
          {ROLE_LABELS[user.role]}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">
          {title}, {user.fullName}
        </h1>
        <p className="mt-2 text-sm text-body">{description}</p>
        <p className="mt-1 text-sm text-body">Akun: {user.email}</p>
      </div>

      <Card>
        <CardContent>
          <CardTitle>Pintasan</CardTitle>
          <CardDescription>
            Pilih menu untuk melanjutkan. Fitur lanjutan hadir pada fase berikutnya.
          </CardDescription>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-20 items-center gap-3 rounded-control border border-line-200 p-4 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <Icon aria-hidden="true" className="h-5 w-5 text-primary-600" />
                  <span className="text-sm font-semibold text-navy-900">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link href="/" className={buttonStyles("secondary", "sm")}>
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
