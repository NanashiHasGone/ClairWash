import type { ReactNode } from "react";

export type StatusTone =
  | "waiting"
  | "confirmed"
  | "processing"
  | "ready"
  | "completed"
  | "rejected"
  | "refunded";

const toneStyles: Record<StatusTone, string> = {
  waiting: "bg-waiting-bg text-waiting-ink",
  confirmed: "bg-confirmed-bg text-confirmed-ink",
  processing: "bg-processing-bg text-processing-ink",
  ready: "bg-ready-bg text-ready-ink",
  completed: "bg-completed-bg text-completed-ink",
  rejected: "bg-rejected-bg text-rejected-ink",
  refunded: "bg-refunded-bg text-refunded-ink",
};

export function StatusBadge({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${toneStyles[tone]}`}
    >
      {children}
    </span>
  );
}
