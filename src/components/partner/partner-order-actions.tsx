"use client";

import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useOrderTransition } from "@/hooks/use-customer-orders";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import type { OrderAction } from "@/services/order.service";
import type { Order } from "@/types/entities";

function isPrimary(action: OrderAction): boolean {
  return action.type === "confirm" || action.type === "complete";
}

export function PartnerOrderActions({
  order,
  actions,
}: {
  order: Order;
  actions: OrderAction[];
}) {
  const { user } = useSession();
  const { showToast } = useToast();
  const transition = useOrderTransition();
  const [isSubmitting, startTransition] = useTransition();
  const [dialogAction, setDialogAction] = useState<OrderAction | null>(null);

  if (actions.length === 0) {
    return (
      <p className="rounded-control bg-surface-50 px-4 py-3 text-sm text-body">
        Tidak ada aksi yang tersedia untuk status pesanan ini.
      </p>
    );
  }

  function confirmAction(note?: string) {
    if (!dialogAction || !user) {
      return;
    }

    const action = dialogAction;

    startTransition(() => {
      const result = transition({
        orderId: order.id,
        to: action.to,
        actor: "partner",
        userId: user.id,
        note,
      });

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(`Pesanan ${order.orderCode} berhasil diperbarui.`, "success");
      setDialogAction(null);
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.type}
            type="button"
            onClick={() => setDialogAction(action)}
            className={`${buttonStyles(isPrimary(action) ? "primary" : "secondary", "sm")} ${
              action.type === "reject" ? "text-danger-600" : ""
            }`}
          >
            {action.label}
          </button>
        ))}
      </div>
      <ConfirmDialog
        open={dialogAction !== null}
        title={dialogAction?.label ?? "Konfirmasi aksi"}
        description={`Pastikan status pesanan ${order.orderCode} akan diperbarui. Perubahan ini tercatat di riwayat pesanan.`}
        confirmLabel={dialogAction?.label ?? "Konfirmasi"}
        noteLabel="Alasan penolakan"
        requiresNote={dialogAction?.requiresNote ?? false}
        showNote={dialogAction?.requiresNote ?? false}
        isSubmitting={isSubmitting}
        onConfirm={confirmAction}
        onClose={() => setDialogAction(null)}
      />
    </>
  );
}
