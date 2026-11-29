"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, MoreHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NotificationBell } from "@/components/layout/notification-bell";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { APP_NAME } from "@/lib/constants/config";
import {
  dashboardNavigationByRole,
  type DashboardNavigationItem,
} from "@/lib/constants/dashboard-navigation";
import { ROLE_LABELS } from "@/lib/constants/roles";

interface DashboardShellProps {
  title: string;
  children: ReactNode;
}

export function DashboardShell({ title, children }: DashboardShellProps) {
  const { user, signOut } = useSession();
  const { showToast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  if (!user) {
    return null;
  }

  const items = dashboardNavigationByRole[user.role];

  function handleLogout() {
    const result = signOut();

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast("Anda telah keluar dari akun.", "success");
    router.replace("/login");
  }

  const overflowItems = items.slice(4);
  const bottomItems = overflowItems.length > 0 ? items.slice(0, 4) : items;

  function renderNavItem(item: DashboardNavigationItem, onNavigate?: () => void) {
    const Icon = item.icon;
    const isActive = pathname === item.href;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={isActive ? "page" : undefined}
        className={`flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${isActive ? "bg-primary-50 text-primary-600" : "text-body"}`}
      >
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line-200 bg-white px-4 py-5 md:flex">
        <Link href="/" className="flex items-center gap-2 px-2">
          <Image src="/images/logo.svg" alt="" width={32} height={32} />
          <span className="text-base font-bold text-navy-900">{APP_NAME}</span>
        </Link>
        <div className="mt-6 px-2">
          <p className="text-sm font-semibold text-navy-900">{title}</p>
          <p className="mt-0.5 text-xs text-body">{user.fullName}</p>
          <p className="text-xs text-body">{ROLE_LABELS[user.role]}</p>
        </div>
        <nav aria-label={`Navigasi ${title}`} className="mt-6 flex-1 space-y-1">
          {items.map((item) => renderNavItem(item))}
        </nav>
        <div className="mb-1 space-y-1 border-t border-line-200 pt-3">
          <NotificationBell placement="sidebar" />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium text-body transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <LogOut aria-hidden="true" className="h-5 w-5" />
          Keluar
        </button>
      </aside>

      <header className="flex items-center justify-between gap-3 border-b border-line-200 bg-white px-4 py-3 md:hidden">
        <div>
          <p className="text-base font-bold text-navy-900">{title}</p>
          <p className="text-xs text-body">{user.fullName}</p>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell placement="header" />
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar dari akun"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <LogOut aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </header>

      {isMoreOpen && overflowItems.length > 0 ? (
        <div className="fixed inset-x-0 bottom-20 z-40 mx-4 rounded-card border border-line-200 bg-white p-3 shadow-lg md:hidden">
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-body">
            Menu lainnya
          </p>
          {overflowItems.map((item) =>
            renderNavItem(item, () => setIsMoreOpen(false)),
          )}
        </div>
      ) : null}

      <main className="pb-24 md:pl-64 md:pb-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</div>
      </main>

      <nav
        aria-label={`Navigasi bawah ${title}`}
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line-200 bg-white px-1 py-1 md:hidden"
      >
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-control px-0.5 text-[10px] font-medium ${isActive ? "text-primary-600" : "text-body"}`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
              <span className="w-full truncate text-center">{item.label}</span>
            </Link>
          );
        })}
        {overflowItems.length > 0 ? (
          <button
            type="button"
            onClick={() => setIsMoreOpen((open) => !open)}
            aria-expanded={isMoreOpen}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-control px-0.5 text-[10px] font-medium ${isMoreOpen ? "text-primary-600" : "text-body"}`}
          >
            <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
            <span>Lainnya</span>
          </button>
        ) : null}
      </nav>
    </div>
  );
}
