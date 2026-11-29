import { Suspense } from "react";
import { CustomerProfile } from "@/components/customer/customer-profile";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Profil Pelanggan - ClairWash",
  description: "Perbarui data diri akun pelanggan ClairWash Anda.",
};

export default function CustomerProfilePage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-10 text-center text-sm text-body">
          Memuat profil...
        </p>
      }
    >
      <CustomerProfile />
    </Suspense>
  );
}
