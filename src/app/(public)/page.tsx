import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FeaturedPartners } from "@/components/customer/featured-partners";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  advantages,
  faqItems,
  howItWorksSteps,
  partnerCalloutIcon,
} from "@/lib/constants/landing-content";

export default function Home() {
  const PartnerIcon = partnerCalloutIcon;

  return (
    <>
      <section className="bg-primary-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center md:py-20 lg:px-8">
          <div>
            <StatusBadge tone="confirmed">
              Laundry on-demand di Palangka Raya
            </StatusBadge>
            <h1 className="mt-5 text-3xl font-bold leading-tight text-navy-900 sm:text-4xl lg:text-5xl">
              Cucian beres, tanpa perlu repot keluar rumah.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-body">
              Bandingkan mitra laundry di Palangka Raya, pilih layanan yang pas,
              lalu pantau pesanan Anda sampai selesai. Semua dalam satu tempat.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/laundry" className={buttonStyles("primary")}>
                Pesan Laundry Sekarang
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link href="/how-it-works" className={buttonStyles("secondary")}>
                Lihat Cara Kerja
              </Link>
            </div>
            <p className="mt-4 text-xs text-body">
              Prototype dengan data contoh. Tidak ada pembayaran sungguhan.
            </p>
          </div>
          <div className="flex justify-center">
            <Image
              src="/images/illustrations/hero-laundry.svg"
              alt="Ilustrasi gelembung sabun, pakaian bersih, dan kotak laundry"
              width={520}
              height={400}
              priority
              className="h-auto w-full max-w-lg rounded-card border border-line-200 bg-white"
            />
          </div>
        </div>
      </section>

      <section
        id="cara-kerja"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-accent-600">CARA KERJA</p>
          <h2 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">
            Empat langkah untuk cucian yang rapi
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-body">
            Alur yang sama dipakai mulai dari mencari mitra sampai cucian
            diterima kembali. Setiap perubahan status dapat dilihat dari halaman
            pesanan.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {howItWorksSteps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Card key={step.title}>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span className="text-xl font-bold text-primary-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <CardTitle className="mt-4">{step.title}</CardTitle>
                  <CardDescription>{step.description}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <FeaturedPartners />

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-accent-600">KEUNGGULAN</p>
            <h2 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">
              Dirancang supaya mudah dipahami
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {advantages.map((advantage) => {
              const Icon = advantage.icon;
              return (
                <Card key={advantage.title}>
                  <CardContent>
                    <span className="flex h-10 w-10 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <CardTitle className="mt-4">{advantage.title}</CardTitle>
                    <CardDescription>{advantage.description}</CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 rounded-card border border-navy-900 bg-navy-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-white/10">
              <PartnerIcon aria-hidden="true" className="h-5 w-5 text-accent-500" />
            </span>
            <div>
              <h2 className="text-xl font-bold">Punya usaha laundry?</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">
                Bergabung sebagai mitra contoh, kelola layanan, dan terima
                pesanan simulasi dari pelanggan dalam satu dashboard.
              </p>
            </div>
          </div>
          <Link href="/register" className={buttonStyles("secondary")}>
            Daftar sebagai Mitra
          </Link>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="lg:col-span-1">
            <p className="text-sm font-semibold text-accent-600">PERTANYAAN UMUM</p>
            <h2 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">
              Yang sering ditanyakan
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-body">
              Klik pertanyaan untuk melihat jawabannya.
            </p>
          </div>
          <div className="lg:col-span-2">
            <FaqAccordion items={faqItems} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-card border border-line-200 bg-primary-50 px-6 py-12 text-center sm:px-12">
          <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">
            Siap mencoba alurnya?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-body">
            Mulai dari pencarian mitra, lalu lihat bagaimana pesanan dibuat
            dan dipantau hingga selesai.
          </p>
          <div className="mt-7">
            <Link href="/laundry" className={buttonStyles("primary")}>
              Mulai Pesan Laundry
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
