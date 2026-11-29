"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { AddressForm } from "@/components/customer/address-form";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import {
  useAddressBook,
  useAddressMutations,
} from "@/hooks/use-address-book";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import type { AddressInput } from "@/schemas/address";
import type { Address } from "@/types/entities";

export function AddressBook() {
  const { user, isReady } = useSession();
  const { data, isLoading, error, retry } = useAddressBook(user?.id ?? null);
  const { createAddress, updateAddress, deleteAddress } = useAddressMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);

  if (!isReady || isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat alamat...</span>
        <LoadingSkeleton className="h-9 w-1/3" />
        <LoadingSkeleton className="mt-6 h-40 w-full" />
        <LoadingSkeleton className="mt-4 h-40 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk mengelola alamat"
          description="Silakan masuk sebagai pelanggan untuk menyimpan alamat penjemputan dan pengantaran."
          icon={MapPin}
        >
          <Link href="/login?next=/customer/addresses" className={buttonStyles("primary")}>
            Masuk
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <QueryErrorState message={error} onRetry={retry} />
      </section>
    );
  }

  const addresses = data ?? [];

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(address: Address) {
    setEditing(address);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditing(null);
  }

  function submitAddress(input: AddressInput) {
    if (!user) {
      return;
    }

    const current = editing;

    startTransition(() => {
      const result = current
        ? updateAddress(user.id, current.id, input)
        : createAddress(user.id, input);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        current ? "Alamat berhasil diperbarui." : "Alamat berhasil ditambahkan.",
        "success",
      );
      closeForm();
    });
  }

  function confirmDelete() {
    if (!user || !deleting) {
      return;
    }

    const target = deleting;

    startTransition(() => {
      const result = deleteAddress(user.id, target.id);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast("Alamat berhasil dihapus.", "success");
      setDeleting(null);
    });
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Alamat Tersimpan</h1>
          <p className="mt-2 text-sm text-body">
            Kelola alamat yang bisa dipilih saat memesan laundry. Pesanan lama
            tidak berubah bila alamat diubah atau dihapus.
          </p>
        </div>
        {!isFormOpen ? (
          <button type="button" onClick={openCreate} className={buttonStyles("primary")}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Tambah Alamat
          </button>
        ) : null}
      </div>

      {isFormOpen ? (
        <div className="mt-6">
          <AddressForm
            key={editing?.id ?? "new"}
            initial={editing}
            isSubmitting={isSubmitting}
            onSubmit={submitAddress}
            onCancel={closeForm}
          />
        </div>
      ) : null}

      {addresses.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="Belum ada alamat"
            description="Tambahkan alamat agar proses pemesanan dengan penjemputan dan pengantaran lebih cepat."
            icon={MapPin}
          >
            <button type="button" onClick={openCreate} className={buttonStyles("primary")}>
              Tambah Alamat
            </button>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <Card key={address.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                      {address.label}
                    </span>
                    <h2 className="mt-3 font-semibold text-navy-900">
                      {address.recipientName}
                    </h2>
                    <p className="mt-1 text-sm text-body">{address.phone}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-body">
                  {address.fullAddress}
                </p>
                {address.notes ? (
                  <p className="mt-2 text-xs text-body">Catatan: {address.notes}</p>
                ) : null}
                <div className="mt-5 flex gap-2 border-t border-line-200 pt-4">
                  <button
                    type="button"
                    onClick={() => openEdit(address)}
                    disabled={isSubmitting}
                    className={buttonStyles("secondary", "sm")}
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(address)}
                    disabled={isSubmitting}
                    className={buttonStyles("secondary", "sm")}
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                    Hapus
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus alamat?"
        description={`Alamat "${deleting?.label ?? ""}" akan dihapus dari daftar Anda. Pesanan yang sudah dibuat tidak berubah.`}
        confirmLabel="Hapus Alamat"
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}
