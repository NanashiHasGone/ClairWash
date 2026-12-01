import Link from "next/link";
import { SearchX } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50">
          <SearchX aria-hidden="true" className="h-7 w-7 text-primary-600" />
        </span>
        <p className="mt-6 text-sm font-semibold text-accent-600">HALAMAN TIDAK DITEMUKAN</p>
        <h1 className="mt-2 text-2xl font-bold text-navy-900 sm:text-3xl">
          Halaman yang Anda cari tidak ada
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-body">
          Tautan mungkin salah, sudah dipindahkan, atau halaman belum tersedia.
          Silakan kembali ke beranda atau cari laundry.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className={buttonStyles("primary")}>
            Ke Beranda
          </Link>
          <Link href="/laundry" className={buttonStyles("secondary")}>
            Cari Laundry
          </Link>
        </div>
      </div>
    </main>
  );
}
