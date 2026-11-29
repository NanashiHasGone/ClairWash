import { PartnerEarningsView } from "@/components/partner/partner-earnings-view";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Pendapatan Mitra - ClairWash",
  description: "Lihat pendapatan bersih dan rincian transaksi usaha Anda.",
};

export default function PartnerEarningsPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
        Pendapatan
      </h1>
      <p className="mt-2 text-sm text-body">
        Rincian pendapatan dihitung dari pesanan yang sudah selesai.
      </p>
      <div className="mt-8">
        <PartnerEarningsView />
      </div>
    </section>
  );
}
