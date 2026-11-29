import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import { prototypeScope } from "@/lib/constants/landing-content";

export const metadata = {
  title: "Tentang Kami - ClairWash",
  description:
    "Tentang ClairWash, ruang lingkup prototype, dan batasan data demonstrasi.",
};

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-accent-600">TENTANG CLAIRWASH</p>
        <h1 className="mt-2 text-3xl font-bold text-navy-900 sm:text-4xl">
          Tentang ClairWash
        </h1>
        <p className="mt-4 text-base leading-relaxed text-body">
          ClairWash adalah prototype website marketplace laundry on-demand
          multi-mitra untuk keperluan tugas akhir. Satu website menghadirkan
          tiga sudut pandang: pelanggan, mitra, dan administrator.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {prototypeScope.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardContent>
                <span className="flex h-10 w-10 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <CardTitle className="mt-4">{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-10">
        <CardContent>
          <CardTitle>Ruang lingkup demonstrasi</CardTitle>
          <CardDescription>
            Seluruh data bisnis disimpan di browser Anda menggunakan
            localStorage. Sesi kerja disimpan terpisah di sessionStorage. Data
            tidak dikirim ke server dan tidak berpindah otomatis ke perangkat
            lain. Pada lingkungan produksi, pemeriksaan akses wajib dilakukan
            di server; di prototype ini pemeriksaan hanya berupa simulasi di
            browser.
          </CardDescription>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/how-it-works" className={buttonStyles("secondary")}>
              Lihat Cara Kerja
            </Link>
            <Link href="/laundry" className={buttonStyles("primary")}>
              Cari Laundry
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
