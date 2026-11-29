import { PartnerProfileForm } from "@/components/partner/partner-profile-form";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Profil Usaha - ClairWash",
  description: "Perbarui informasi dan pengaturan usaha laundry Anda.",
};

export default function PartnerProfilePage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
        Profil Usaha
      </h1>
      <p className="mt-2 text-sm text-body">
        Perubahan profil tidak mengubah data pada pesanan yang sudah dibuat.
      </p>
      <div className="mt-8">
        <PartnerProfileForm />
      </div>
    </section>
  );
}
