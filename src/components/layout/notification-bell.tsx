"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import {
  useNotificationInbox,
  useNotificationMutations,
} from "@/hooks/use-notifications";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { formatDateTime } from "@/lib/utils/date";

interface NotificationBellProps {
  placement: "sidebar" | "header";
}

export function NotificationBell({ placement }: NotificationBellProps) {
  const { user } = useSession();
  const { showToast } = useToast();
  const { data, isLoading, error, retry } = useNotificationInbox(
    user?.id ?? null,
  );
  const { markAsRead, markAllAsRead } = useNotificationMutations();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const unreadCount = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function handleMark(id: string) {
    if (!user) {
      return;
    }

    startTransition(() => {
      const result = markAsRead(user.id, id);

      if (!result.ok) {
        showToast(result.error.message, "error");
      }
    });
  }

  function handleMarkAll() {
    if (!user) {
      return;
    }

    startTransition(() => {
      const result = markAllAsRead(user.id);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        result.value > 0
          ? `${result.value} notifikasi ditandai sudah dibaca.`
          : "Semua notifikasi sudah dibaca.",
        "success",
      );
    });
  }

  const triggerClass =
    placement === "sidebar"
      ? "flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium text-body transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      : "inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-200 text-body transition-colors duration-150 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";

  const panelClass =
    placement === "sidebar"
      ? "absolute left-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-card border border-line-200 bg-white p-3 shadow-lg"
      : "fixed inset-x-4 bottom-20 z-50 max-h-[70vh] overflow-y-auto rounded-card border border-line-200 bg-white p-3 shadow-lg md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-full md:mt-2 md:w-80 md:overflow-visible";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ""}`}
        className={triggerClass}
      >
        <span className="relative inline-flex">
          <Bell aria-hidden="true" className="h-5 w-5 shrink-0" />
          {unreadCount > 0 ? (
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rejected px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </span>
        {placement === "sidebar" ? <span>Notifikasi</span> : null}
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Daftar notifikasi"
          className={panelClass}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-navy-900">Notifikasi</h2>
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={isSubmitting || unreadCount === 0}
              className={buttonStyles("ghost", "sm")}
            >
              <CheckCheck aria-hidden="true" className="h-4 w-4" />
              Tandai semua
            </button>
          </div>

          {isLoading ? (
            <div className="mt-3 space-y-2" role="status">
              <span className="sr-only">Memuat notifikasi...</span>
              <LoadingSkeleton className="h-12 w-full" />
              <LoadingSkeleton className="h-12 w-full" />
            </div>
          ) : null}

          {!isLoading && error ? (
            <div className="mt-3 rounded-control bg-surface-50 p-3 text-sm text-body">
              <p>{error}</p>
              <button
                type="button"
                onClick={retry}
                className={`${buttonStyles("secondary", "sm")} mt-3`}
              >
                Coba lagi
              </button>
            </div>
          ) : null}

          {!isLoading && !error && (data?.notifications.length ?? 0) === 0 ? (
            <p className="mt-3 rounded-control bg-surface-50 p-4 text-center text-sm text-body">
              Belum ada notifikasi untuk akun ini.
            </p>
          ) : null}

          {!isLoading && !error && (data?.notifications.length ?? 0) > 0 ? (
            <ul className="mt-3 max-h-72 divide-y divide-line-200 overflow-y-auto">
              {data?.notifications.map((notification) => (
                <li key={notification.id} className="py-3 first:pt-0">
                  <p className="text-sm leading-relaxed text-navy-900">
                    {notification.message}
                  </p>
                  <p className="mt-1 text-xs text-body">
                    {formatDateTime(notification.createdAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {!notification.readAt ? (
                      <button
                        type="button"
                        onClick={() => handleMark(notification.id)}
                        disabled={isSubmitting}
                        className={buttonStyles("secondary", "sm")}
                      >
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        Tandai dibaca
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-completed">
                        Sudah dibaca
                      </span>
                    )}
                    {notification.orderId && user?.role === "customer" ? (
                      <Link
                        href={`/customer/orders/${notification.orderId}`}
                        onClick={() => setIsOpen(false)}
                        className={buttonStyles("ghost", "sm")}
                      >
                        Lihat Pesanan
                      </Link>
                    ) : null}
                    {notification.orderId && user?.role === "partner" ? (
                      <Link
                        href={`/partner/orders/${notification.orderId}`}
                        onClick={() => setIsOpen(false)}
                        className={buttonStyles("ghost", "sm")}
                      >
                        Lihat Pesanan
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
