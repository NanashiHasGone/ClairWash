import { AdminPartnerList } from "@/components/admin/admin-partner-list";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Data Mitra - ClairWash",
  description: "Kelola status aktif mitra dan data usahanya.",
};

export default function AdminPartnersPage() {
  return <AdminPartnerList />;
}
