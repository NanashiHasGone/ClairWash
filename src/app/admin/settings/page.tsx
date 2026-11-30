import { AdminDemoTools } from "@/components/admin/admin-demo-tools";
import { AdminSettings } from "@/components/admin/admin-settings";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Pengaturan - ClairWash",
  description: "Tarif komisi, data demo, ekspor, impor, dan reset prototype.",
};

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminSettings />
      <AdminDemoTools />
    </div>
  );
}
