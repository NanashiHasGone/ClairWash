import { PartnerOrderList } from "@/components/partner/partner-order-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Pesanan Masuk - ClairWash",
  description: "Terima, tolak, dan pantau pesanan pelanggan.",
};

const groups = [
  "new",
  "pickup",
  "processing",
  "ready",
  "completed",
  "closed",
] as const;

export default function PartnerOrdersPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
        Pesanan Masuk
      </h1>
      <p className="mt-2 text-sm text-body">
        Kelola seluruh pesanan usaha Anda dari yang baru masuk hingga selesai.
      </p>
      <div className="mt-8">
        <PartnerOrderList groups={groups} defaultGroup="new" />
      </div>
    </section>
  );
}
