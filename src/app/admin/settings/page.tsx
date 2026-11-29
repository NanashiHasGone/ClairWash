// TEMPORARY: platform settings and demo tools will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function AdminSettingsPage() {
  return (
    <ComingSoon
      title="Pengaturan Platform"
      description="Tarif komisi, data demo, dan alat reset akan tersedia di sini."
      feature="pengaturan platform"
      backHref="/admin/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
