// TEMPORARY: customer management will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function AdminCustomersPage() {
  return (
    <ComingSoon
      title="Data Pelanggan"
      description="Lihat dan kelola akun pelanggan ClairWash di sini."
      feature="manajemen pelanggan"
      backHref="/admin/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
