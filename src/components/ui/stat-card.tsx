import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
  icon: LucideIcon;
  tone?: "primary" | "accent" | "waiting";
}

const toneStyles: Record<NonNullable<StatCardProps["tone"]>, string> = {
  primary: "bg-primary-50 text-primary-600",
  accent: "bg-completed-bg text-completed",
  waiting: "bg-waiting-bg text-waiting-ink",
};

export function StatCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "primary",
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-body">{label}</p>
            <p className="mt-2 break-words text-xl font-bold text-navy-900 sm:text-2xl">
              {value}
            </p>
            {description ? (
              <p className="mt-1 text-xs text-body">{description}</p>
            ) : null}
          </div>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${toneStyles[tone]}`}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
