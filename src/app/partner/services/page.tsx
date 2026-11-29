import { PartnerServiceManager } from "@/components/partner/partner-service-manager";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Layanan Mitra - ClairWash",
  description: "Kelola layanan dan harga laundry usaha Anda.",
};

export default function PartnerServicesPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Layanan</h1>
      <p className="mt-2 text-sm text-body">
        Tambah, ubah, atau arsipkan layanan. Harga pada pesanan lama tetap
        mengikuti snapshot saat pesanan dibuat.
      </p>
      <div className="mt-8">
        <PartnerServiceManager />
      </div>
    </section>
  );
}
