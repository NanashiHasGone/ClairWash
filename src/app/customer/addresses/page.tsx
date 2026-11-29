import { Suspense } from "react";
import { AddressBook } from "@/components/customer/address-book";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export const metadata = {
  title: "Alamat Tersimpan - ClairWash",
  description: "Kelola alamat penjemputan dan pengantaran laundry Anda.",
};

export default function CustomerAddressesPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-10 text-center text-sm text-body">
          Memuat alamat...
        </p>
      }
    >
      <AddressBook />
    </Suspense>
  );
}
