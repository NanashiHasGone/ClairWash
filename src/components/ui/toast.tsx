import { CircleCheck, Info, X } from "lucide-react";

export type ToastTone = "success" | "info" | "error";

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-60 flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:w-80"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-start gap-3 rounded-card border border-line-200 bg-white p-4 shadow-lg"
        >
          {toast.tone === "success" ? (
            <CircleCheck
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-completed"
            />
          ) : (
            <Info
              aria-hidden="true"
              className={`mt-0.5 h-5 w-5 shrink-0 ${toast.tone === "error" ? "text-rejected" : "text-primary-600"}`}
            />
          )}
          <p className="flex-1 text-sm leading-relaxed text-body">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Tutup pemberitahuan"
            className="rounded-control p-1 text-body transition-colors duration-150 hover:bg-surface-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
