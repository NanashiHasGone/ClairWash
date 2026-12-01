import { formatRupiah } from "@/lib/utils/currency";
import { formatWeightInput } from "@/lib/utils/number-input";
import type {
  OrderAdjustment,
  OrderStatus,
  OrderStatusHistory,
} from "@/types/entities";

export type TimelineEvent =
  | {
      id: string;
      createdAt: string;
      kind: "status";
      status: OrderStatus;
      note?: string;
    }
  | {
      id: string;
      createdAt: string;
      kind: "adjustment";
      label: string;
      note: string;
    };

const adjustmentLabels: Record<
  OrderAdjustment["decision"],
  string
> = {
  menunggu: "Menunggu persetujuan penyesuaian",
  diterapkan_otomatis: "Berat timbangan dicatat",
  disetujui: "Penyesuaian disetujui pelanggan",
  ditolak: "Penyesuaian ditolak pelanggan",
};

function buildAdjustmentEvents(
  adjustment: OrderAdjustment,
): TimelineEvent[] {
  const events: TimelineEvent[] = [
    {
      id: `${adjustment.id}-recorded`,
      createdAt: adjustment.createdAt,
      kind: "adjustment",
      label: "Berat timbangan dicatat",
      note: `Berat aktual ${formatWeightInput(adjustment.actualWeightKg)} kg. ${
        adjustment.requiredApproval
          ? `Menunggu persetujuan. Total sementara ${formatRupiah(adjustment.previousTotalPrice)}.`
          : `Diterapkan otomatis. Total final ${formatRupiah(adjustment.adjustedTotalPrice)}.`
      }`,
    },
  ];

  if (!adjustment.decidedAt || adjustment.decision === "menunggu") {
    return events;
  }

  const isRejected = adjustment.decision === "ditolak";

  events.push({
    id: `${adjustment.id}-decided`,
    createdAt: adjustment.decidedAt,
    kind: "adjustment",
    label: adjustmentLabels[adjustment.decision],
    note: isRejected
      ? "Pesanan dibatalkan dan pembayaran digital dikembalikan secara simulasi."
      : `Disetujui dengan berat ${formatWeightInput(adjustment.actualWeightKg)} kg. Total menjadi ${formatRupiah(adjustment.adjustedTotalPrice)}.`,
  });

  return events;
}

export function buildOrderTimelineEvents(
  history: readonly OrderStatusHistory[],
  adjustment: OrderAdjustment | null,
): TimelineEvent[] {
  const events: TimelineEvent[] = history.map((item) => ({
    id: item.id,
    createdAt: item.createdAt,
    kind: "status",
    status: item.newStatus,
    note: item.note,
  }));

  if (adjustment) {
    events.push(...buildAdjustmentEvents(adjustment));
  }

  const priority = (event: TimelineEvent) =>
    event.kind === "status" ? 0 : event.id.endsWith("-recorded") ? 1 : 2;

  return events.sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) || priority(a) - priority(b),
  );
}
