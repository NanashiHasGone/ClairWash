import { describe, expect, it } from "vitest";
import { seedIfNeeded } from "@/data/seed";
import { getDemoAccount } from "@/lib/auth/demo-accounts";
import { createError, type AppError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import { createMemoryStorageAdapter } from "@/lib/storage/memory-storage.adapter";
import { createContainer } from "./container";
import { createNotificationService } from "./notification.service";

const seedTime = new Date("2026-11-29T09:00:00.000Z");

function unwrap<T>(result: Result<T, AppError>): T {
  if (!result.ok) {
    throw new Error(result.error.message);
  }
  return result.value;
}

async function setup() {
  const container = createContainer(createMemoryStorageAdapter());
  unwrap(await seedIfNeeded(container, { now: seedTime }));
  return { container, service: createNotificationService(container) };
}

function findUserByEmail(
  container: Awaited<ReturnType<typeof setup>>["container"],
  email: string,
) {
  const user = unwrap(container.repositories.users.getAll()).find(
    (item) => item.email === email,
  );
  if (!user) {
    throw new Error(`Pengguna ${email} tidak ditemukan.`);
  }
  return user;
}

describe("notification service", () => {
  it("mendaftarkan notifikasi per pengguna terurut terbaru dan menghitung belum dibaca", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;
    const dimasId = findUserByEmail(
      container,
      getDemoAccount("customer2").email,
    ).id;
    const raniInbox = unwrap(service.getInbox(raniId));
    const dimasInbox = unwrap(service.getInbox(dimasId));

    expect(raniInbox.notifications).toHaveLength(2);
    expect(dimasInbox.notifications).toHaveLength(2);
    expect(
      raniInbox.notifications.every((item) => item.userId === raniId),
    ).toBe(true);
    expect(raniInbox.unreadCount).toBe(2);
    expect(dimasInbox.unreadCount).toBe(2);

    for (let index = 1; index < raniInbox.notifications.length; index += 1) {
      expect(
        raniInbox.notifications[index - 1].createdAt >=
          raniInbox.notifications[index].createdAt,
      ).toBe(true);
    }
  });

  it("hanya menandai notifikasi milik sendiri sebagai dibaca", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;
    const dimasId = findUserByEmail(
      container,
      getDemoAccount("customer2").email,
    ).id;
    const notification = unwrap(service.getInbox(raniId)).notifications[0];

    if (!notification) {
      throw new Error("Notifikasi seed Rani tidak ditemukan.");
    }

    const foreign = service.markAsRead(dimasId, notification.id);
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error.code).toBe("FORBIDDEN");
    }

    const marked = unwrap(service.markAsRead(raniId, notification.id));
    expect(marked.id).toBe(notification.id);
    expect(typeof marked.readAt).toBe("string");
    expect(unwrap(service.getInbox(raniId)).unreadCount).toBe(1);
    expect(unwrap(service.getInbox(dimasId)).unreadCount).toBe(2);
  });

  it("menolak notifikasi tidak ada dan id pengguna tidak valid", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;

    const missing = service.markAsRead(raniId, "ntf_tidak_ada");
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.error.code).toBe("NOT_FOUND");
    }

    const invalidUser = service.getInbox("  ");
    expect(invalidUser.ok).toBe(false);
    if (!invalidUser.ok) {
      expect(invalidUser.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("menandai semua notifikasi milik pengguna sebagai dibaca", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;
    const dimasId = findUserByEmail(
      container,
      getDemoAccount("customer2").email,
    ).id;

    expect(unwrap(service.markAllAsRead(raniId))).toBe(2);
    expect(unwrap(service.getInbox(raniId)).unreadCount).toBe(0);
    expect(unwrap(service.getInbox(dimasId)).unreadCount).toBe(2);
    expect(
      unwrap(service.getInbox(raniId)).notifications.every(
        (item) => typeof item.readAt === "string",
      ),
    ).toBe(true);
  });

  it("idempoten saat menandai notifikasi yang sudah dibaca", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;
    const notification = unwrap(service.getInbox(raniId)).notifications[0];
    if (!notification) {
      throw new Error("Notifikasi seed Rani tidak ditemukan.");
    }

    const first = unwrap(service.markAsRead(raniId, notification.id));
    const second = unwrap(service.markAsRead(raniId, notification.id));

    expect(second.readAt).toBe(first.readAt);
    expect(unwrap(service.getInbox(raniId)).unreadCount).toBe(1);
  });

  it("meneruskan error repository", async () => {
    const { container, service } = await setup();
    const raniId = findUserByEmail(
      container,
      getDemoAccount("customer").email,
    ).id;
    container.repositories.notifications.getAll = () =>
      err(createError("STORAGE_CORRUPT"));

    const result = service.getInbox(raniId);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("STORAGE_CORRUPT");
    }
  });
});
