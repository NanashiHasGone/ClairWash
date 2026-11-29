// TEMPORARY: partner management will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function AdminPartnersPage() {
  return (
    <ComingSoon
      title="Data Mitra"
      description="Kelola status aktif mitra dan data usahanya di halaman ini."
      feature="manajemen mitra"
      backHref="/admin/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
