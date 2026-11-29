"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { TextInput } from "@/components/ui/text-input";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { ROLE_LABELS } from "@/lib/constants/roles";
import { formatDateTime } from "@/lib/utils/date";
import {
  profileSchema,
  type ProfileInput,
} from "@/schemas/auth";
import type { User } from "@/types/entities";

function ProfileForm({ user }: { user: User }) {
  const { updateProfile } = useSession();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user.fullName,
      phone: user.phone,
    },
  });

  useEffect(() => {
    reset({ fullName: user.fullName, phone: user.phone });
  }, [reset, user.fullName, user.phone]);

  const onSubmit = handleSubmit((values) => {
    startTransition(() => {
      const result = updateProfile(values);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      reset({ fullName: result.value.fullName, phone: result.value.phone });
      showToast("Profil berhasil diperbarui.", "success");
    });
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-card border border-line-200 bg-white p-5 sm:p-6"
      >
        <h2 className="text-lg font-semibold text-navy-900">Data Diri</h2>
        <p className="mt-1 text-sm text-body">
          Nama dan nomor telepon dapat diperbarui kapan saja.
        </p>

        <div className="mt-5 grid gap-4">
          <TextInput
            label="Nama lengkap"
            autoComplete="name"
            error={errors.fullName?.message}
            {...register("fullName")}
          />
          <TextInput
            label="Nomor telepon"
            type="tel"
            autoComplete="tel"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-sm font-medium text-navy-900"
            >
              Email akun
            </label>
            <input
              id="profile-email"
              value={user.email}
              readOnly
              aria-describedby="profile-email-hint"
              className="min-h-11 w-full rounded-control border border-line-200 bg-surface-50 px-3 text-sm text-body"
            />
            <p id="profile-email-hint" className="mt-1.5 text-xs text-body">
              Email digunakan untuk masuk dan tidak dapat diubah di prototype ini.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => reset({ fullName: user.fullName, phone: user.phone })}
            disabled={isSubmitting || !isDirty}
            className={buttonStyles("secondary")}
          >
            Kembalikan
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !isDirty}
            className={buttonStyles("primary")}
            aria-busy={isSubmitting || undefined}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>

      <Card>
        <CardContent className="p-5">
          <h2 className="text-base font-semibold text-navy-900">Informasi Akun</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-body">Peran</dt>
              <dd className="font-medium text-navy-900">{ROLE_LABELS[user.role]}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-body">Status</dt>
              <dd className="font-medium text-navy-900">
                {user.status === "active" ? "Aktif" : "Tidak aktif"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-body">Bergabung</dt>
              <dd className="text-right font-medium text-navy-900">
                {formatDateTime(user.createdAt)}
              </dd>
            </div>
          </dl>
          <Link
            href="/customer/addresses"
            className={`${buttonStyles("secondary")} mt-6 w-full`}
          >
            Kelola Alamat
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export function CustomerProfile() {
  const { user, isReady } = useSession();

  if (!isReady) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat profil...</span>
        <LoadingSkeleton className="h-9 w-1/3" />
        <LoadingSkeleton className="mt-6 h-80 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-card border border-line-200 bg-white p-6 text-center">
          <h1 className="text-lg font-semibold text-navy-900">Profil Pelanggan</h1>
          <p className="mt-2 text-sm text-body">
            Masuk sebagai pelanggan untuk melihat dan mengubah profil Anda.
          </p>
          <Link href="/login?next=/customer/profile" className={`${buttonStyles("primary")} mt-5`}>
            Masuk
          </Link>
        </div>
      </section>
    );
  }

  if (user.role !== "customer") {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-card border border-line-200 bg-white p-6 text-center">
          <h1 className="text-lg font-semibold text-navy-900">Akses Terbatas</h1>
          <p className="mt-2 text-sm text-body">
            Halaman ini hanya tersedia untuk akun pelanggan.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">Profil Pelanggan</h1>
      <p className="mt-2 text-sm text-body">
        Perbarui data diri yang digunakan untuk pemesanan laundry.
      </p>
      <div className="mt-6">
        <ProfileForm key={user.id} user={user} />
      </div>
    </section>
  );
}
