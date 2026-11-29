import { createError, type AppError } from "@/lib/errors";
import { ok, type Result } from "@/lib/result";
import {
  notificationIdSchema,
  notificationUserIdSchema,
} from "@/schemas/notification";
import { nowIso } from "@/lib/utils/date";
import type { Notification } from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

export interface NotificationInbox {
  notifications: Notification[];
  unreadCount: number;
}

export interface NotificationService {
  listForUser(userId: string): Result<Notification[]>;
  countUnreadForUser(userId: string): Result<number>;
  getInbox(userId: string): Result<NotificationInbox>;
  markAsRead(userId: string, notificationId: string): Result<Notification>;
  markAllAsRead(userId: string): Result<number>;
}

export function createNotificationService(
  container: ServiceContainer = createDefaultContainer(),
): NotificationService {
  const repository = container.repositories.notifications;

  function resolveUser(rawUserId: string): Result<string> {
    const parsed = notificationUserIdSchema.safeParse(rawUserId);

    if (!parsed.success) {
      return {
        ok: false,
        error: createError("VALIDATION_FAILED", "Pengguna tidak valid."),
      };
    }

    const userResult = container.repositories.users.getById(parsed.data);

    if (!userResult.ok) {
      return { ok: false, error: userResult.error };
    }

    if (!userResult.value) {
      return {
        ok: false,
        error: createError("NOT_FOUND", "Pengguna tidak ditemukan."),
      };
    }

    if (userResult.value.status !== "active") {
      return {
        ok: false,
        error: createError("FORBIDDEN", "Akun ini tidak aktif."),
      };
    }

    return ok(parsed.data);
  }

  function listForUser(userId: string): Result<Notification[]> {
    const user = resolveUser(userId);

    if (!user.ok) {
      return { ok: false, error: user.error };
    }

    const result = repository.getAll();

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    return ok(
      result.value
        .filter((item) => item.userId === user.value)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  function countUnreadForUser(userId: string): Result<number> {
    const notifications = listForUser(userId);

    if (!notifications.ok) {
      return { ok: false, error: notifications.error };
    }

    return ok(notifications.value.filter((item) => !item.readAt).length);
  }

  function getInbox(userId: string): Result<NotificationInbox> {
    const notifications = listForUser(userId);

    if (!notifications.ok) {
      return { ok: false, error: notifications.error };
    }

    return ok({
      notifications: notifications.value,
      unreadCount: notifications.value.filter((item) => !item.readAt).length,
    });
  }

  function resolveOwnedNotification(
    userId: string,
    rawNotificationId: string,
  ): Result<Notification> {
    const user = resolveUser(userId);

    if (!user.ok) {
      return { ok: false, error: user.error };
    }

    const parsedId = notificationIdSchema.safeParse(rawNotificationId);

    if (!parsedId.success) {
      return {
        ok: false,
        error: createError("VALIDATION_FAILED", "Notifikasi tidak ditemukan."),
      };
    }

    const result = repository.getById(parsedId.data);

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    const notification = result.value;

    if (!notification) {
      return {
        ok: false,
        error: createError("NOT_FOUND", "Notifikasi tidak ditemukan."),
      };
    }

    if (notification.userId !== user.value) {
      return {
        ok: false,
        error: createError("FORBIDDEN", "Notifikasi ini bukan milik Anda."),
      };
    }

    return ok(notification);
  }

  function markAsRead(
    userId: string,
    notificationId: string,
  ): Result<Notification> {
    const notification = resolveOwnedNotification(userId, notificationId);

    if (!notification.ok) {
      return { ok: false, error: notification.error };
    }

    if (notification.value.readAt) {
      return ok(notification.value);
    }

    return repository.update({
      ...notification.value,
      readAt: nowIso(),
    });
  }

  function markAllAsRead(userId: string): Result<number> {
    const notifications = listForUser(userId);

    if (!notifications.ok) {
      return { ok: false, error: notifications.error };
    }

    const timestamp = nowIso();
    let count = 0;

    for (const notification of notifications.value) {
      if (notification.readAt) {
        continue;
      }

      const result = repository.update({ ...notification, readAt: timestamp });

      if (!result.ok) {
        const error: AppError = result.error;
        return { ok: false, error };
      }

      count += 1;
    }

    return ok(count);
  }

  return {
    listForUser,
    countUnreadForUser,
    getInbox,
    markAsRead,
    markAllAsRead,
  };
}
