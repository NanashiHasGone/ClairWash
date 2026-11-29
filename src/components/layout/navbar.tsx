"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { APP_NAME } from "@/lib/constants/config";
import { dashboardPaths } from "@/lib/constants/dashboard-navigation";
import type { NavigationItem } from "@/lib/constants/navigation";

interface NavbarProps {
  publicItems: NavigationItem[];
  authItems: NavigationItem[];
}

export function Navbar({ publicItems, authItems }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useSession();
  const { showToast } = useToast();

  function handleLogout() {
    const result = signOut();

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    setIsMenuOpen(false);
    showToast("Anda telah keluar dari akun.", "success");
    router.replace("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => setIsMenuOpen(false)}
          className="flex items-center gap-2 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          aria-label={`${APP_NAME} — ke beranda`}
        >
          <Image
            src="/images/logo.svg"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9"
          />
          <span className="text-lg font-bold tracking-tight text-navy-900">
            {APP_NAME}
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {publicItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${isActive ? "text-primary-600" : "text-body"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className="max-w-40 truncate text-sm font-medium text-navy-900">
                {user.fullName}
              </span>
              <Link
                href={dashboardPaths[user.role]}
                className={buttonStyles("secondary", "sm")}
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={buttonStyles("ghost", "sm")}
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link href={authItems[0].href} className={buttonStyles("ghost", "sm")}>
                {authItems[0].label}
              </Link>
              <Link href={authItems[1].href} className={buttonStyles("primary", "sm")}>
                {authItems[1].label}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={isMenuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-200 text-navy-900 transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 md:hidden"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </div>

      {isMenuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Navigasi utama mobile"
          className="border-t border-line-200 bg-white px-4 pb-5 pt-2 md:hidden"
        >
          {publicItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-control px-3 text-sm font-medium transition-colors duration-150 hover:bg-primary-50 ${isActive ? "text-primary-600" : "text-body"}`}
              >
                {item.label}
              </Link>
            );
          })}
          {user ? (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line-200 pt-4">
              <Link
                href={dashboardPaths[user.role]}
                onClick={() => setIsMenuOpen(false)}
                className={buttonStyles("primary", "sm")}
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={buttonStyles("secondary", "sm")}
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line-200 pt-4">
              {authItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={buttonStyles(item.href === authItems[1].href ? "primary" : "secondary", "sm")}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </nav>
      ) : null}
    </header>
  );
}
