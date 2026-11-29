import type { ReactNode } from "react";
import { CircleAlert, SearchX, type LucideIcon } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  children?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon: Icon = SearchX,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-line-200 bg-white px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50">
        <Icon aria-hidden="true" className="h-6 w-6 text-primary-600" />
      </span>
      <div>
        <h3 className="text-base font-semibold text-navy-900">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-body">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

export function QueryErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <EmptyState
      title="Gagal memuat data"
      description={message}
      icon={CircleAlert}
    >
      <button type="button" onClick={onRetry} className={buttonStyles("primary")}>
        Coba Lagi
      </button>
    </EmptyState>
  );
}
