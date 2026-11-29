import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { howItWorksSteps } from "@/lib/constants/landing-content";

export const metadata = {
  title: "Cara Kerja - ClairWash",
  description:
    "Alur memesan laundry di ClairWash mulai dari mencari mitra sampai pesanan selesai.",
};

export default function HowItWorksPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-accent-600">ALUR LAYANAN</p>
        <h1 className="mt-2 text-3xl font-bold text-navy-900 sm:text-4xl">
          Cara kerja ClairWash
        </h1>
        <p className="mt-4 text-base leading-relaxed text-body">
          Prototype ini menyimulasikan alur lengkap layanan laundry on-demand.
          Ikuti empat langkah berikut untuk melihat bagaimana pesanan dibuat
          dan dipantau.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {howItWorksSteps.map((step, index) => {
          const Icon = step.icon;
          return (
            <Card key={step.title}>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="text-lg font-bold text-primary-600 sm:hidden">
                    Langkah {index + 1}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-navy-900">
                    {index + 1}. {step.title}
                  </h2>
                  <CardDescription>{step.description}</CardDescription>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-10">
        <CardContent>
          <CardTitle>Setelah pesanan dibuat</CardTitle>
          <CardDescription>
            Setiap perubahan status tercatat pada riwayat pesanan. Status
            ditampilkan dengan warna dan label Bahasa Indonesia, sehingga
            perkembangan cucian dapat diikuti tanpa menebak-nebak.
          </CardDescription>
          <div className="mt-5">
            <Link href="/laundry" className={buttonStyles("primary")}>
              Cari Laundry
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
