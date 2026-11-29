import { PartnerOrderList } from "@/components/partner/partner-order-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Pesanan Aktif - ClairWash",
  description: "Pantau pesanan yang masih berjalan di usaha Anda.",
};

const groups = ["new", "pickup", "processing", "ready"] as const;

export default function PartnerActiveOrdersPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
        Pesanan Aktif
      </h1>
      <p className="mt-2 text-sm text-body">
        Fokus pada pesanan yang belum selesai dan masih perlu ditangani.
      </p>
      <div className="mt-8">
        <PartnerOrderList
          groups={groups}
          defaultGroup="pickup"
          emptyDescription="Tidak ada pesanan aktif saat ini."
        />
      </div>
    </section>
  );
}
