// TEMPORARY: shared placeholder until the real page is implemented in a later phase.
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";

interface ComingSoonProps {
  title: string;
  description: string;
  feature: string;
  backHref?: string;
  backLabel?: string;
}

export function ComingSoon({
  title,
  description,
  feature,
  backHref = "/",
  backLabel = "Kembali ke Beranda",
}: ComingSoonProps) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Card className="px-6 py-12 text-center sm:px-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50">
          <Sparkles aria-hidden="true" className="h-6 w-6 text-primary-600" />
        </div>
        <div className="mt-5">
          <StatusBadge tone="waiting">Segera Hadir</StatusBadge>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-navy-900 sm:text-3xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-body sm:text-base">
          {description}
        </p>
        <p className="mx-auto mt-4 max-w-xl text-sm text-body">
          Halaman {feature} sedang disiapkan pada fase berikutnya. Sementara
          ini, jelajahi alur layanan yang sudah tersedia.
        </p>
        <div className="mt-8">
          <Link href={backHref} className={buttonStyles("primary")}>
            {backLabel}
          </Link>
        </div>
      </Card>
    </section>
  );
}
