"use client";

import { useCallback, useMemo } from "react";
import { ok } from "@/lib/result";
import {
  createNotificationService,
  type NotificationInbox,
} from "@/services/notification.service";
import {
  useServiceQuery,
  type ServiceQueryState,
} from "./use-service-query";

const EMPTY_INBOX: NotificationInbox = { notifications: [], unreadCount: 0 };

export function useNotificationInbox(
  userId: string | null,
): ServiceQueryState<NotificationInbox> {
  const service = useMemo(() => createNotificationService(), []);
  const load = useCallback(
    () => (userId ? service.getInbox(userId) : ok<NotificationInbox>(EMPTY_INBOX)),
    [service, userId],
  );

  return useServiceQuery(load, !userId);
}

export function useNotificationMutations() {
  const service = useMemo(() => createNotificationService(), []);

  const markAsRead = useCallback(
    (userId: string, notificationId: string) =>
      service.markAsRead(userId, notificationId),
    [service],
  );

  const markAllAsRead = useCallback(
    (userId: string) => service.markAllAsRead(userId),
    [service],
  );

  return { markAsRead, markAllAsRead };
}
