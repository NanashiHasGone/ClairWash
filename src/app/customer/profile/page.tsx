// TEMPORARY: customer profile will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function CustomerProfilePage() {
  return (
    <ComingSoon
      title="Profil Pelanggan"
      description="Informasi akun dan data diri Anda akan tersedia di sini."
      feature="profil pelanggan"
      backHref="/customer/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
