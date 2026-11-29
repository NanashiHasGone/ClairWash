// TEMPORARY: partner business profile will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function PartnerProfilePage() {
  return (
    <ComingSoon
      title="Profil Usaha"
      description="Data usaha, jam operasional, dan area layanan Anda akan tersedia di sini."
      feature="profil usaha mitra"
      backHref="/partner/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
