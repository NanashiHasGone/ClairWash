import Link from "next/link";
import { APP_NAME } from "@/lib/constants/config";
import type { NavigationItem } from "@/lib/constants/navigation";

export function Footer({ items }: { items: NavigationItem[] }) {
  return (
    <footer className="mt-16 border-t border-line-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-bold text-navy-900">{APP_NAME}</p>
          <p className="mt-1 text-sm text-body">
            Prototype marketplace laundry on-demand multi-mitra untuk wilayah
            simulasi Palangka Raya.
          </p>
        </div>
        <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-control text-sm text-body transition-colors duration-150 hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-line-200 px-4 py-4 text-center text-xs text-body">
        Seluruh data adalah contoh untuk keperluan demonstrasi tugas akhir.
      </div>
    </footer>
  );
}
