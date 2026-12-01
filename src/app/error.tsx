"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CircleAlert } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep a local diagnostic signal without exposing sensitive user data.
    void error;
  }, [error]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center" role="alert">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rejected-bg">
          <CircleAlert aria-hidden="true" className="h-7 w-7 text-rejected" />
        </span>
        <h1 className="mt-6 text-2xl font-bold text-navy-900 sm:text-3xl">
          Terjadi kesalahan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-body">
          Halaman tidak dapat dimuat saat ini. Coba muat ulang atau kembali ke
          beranda.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button type="button" onClick={reset}>
            Coba Lagi
          </Button>
          <Link href="/" className={buttonStyles("secondary")}>
            Ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
