// TEMPORARY: address management will be implemented in a later phase.
// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

import { ComingSoon } from "@/components/shared/coming-soon";

export default function CustomerAddressesPage() {
  return (
    <ComingSoon
      title="Alamat Tersimpan"
      description="Kelola alamat penjemputan dan pengantaran Anda di halaman ini."
      feature="manajemen alamat"
      backHref="/customer/dashboard"
      backLabel="Kembali ke Dashboard"
    />
  );
}
