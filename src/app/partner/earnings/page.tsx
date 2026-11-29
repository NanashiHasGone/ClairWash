// TEMPORARY: partner earnings report will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function PartnerEarningsPage() {
  return (
    <ComingSoon
      title="Pendapatan"
      description="Ringkasan transaksi, komisi, dan pendapatan bersih mitra akan ditampilkan di sini."
      feature="pendapatan mitra"
      backHref="/partner/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
