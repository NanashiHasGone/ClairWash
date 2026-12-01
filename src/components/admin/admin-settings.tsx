"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { TextInput } from "@/components/ui/text-input";
import { useAdminMutations, useAdminSettings } from "@/hooks/use-admin";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import {
  adminSettingsInputSchema,
  type AdminSettingsInput,
} from "@/schemas/admin";
import type { PlatformSettings } from "@/types/entities";

function parseDecimalInput(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }

  const normalized = String(value).trim().replace(/\s/g, "").replace(",", ".");

  return normalized === "" ? Number.NaN : Number(normalized);
}

function toInputValues(settings: PlatformSettings): AdminSettingsInput {
  return {
    commissionRate: settings.commissionRate,
    serviceFee: settings.serviceFee,
    platformName: settings.platformName,
    supportPhone: settings.supportPhone,
    operatingArea: settings.operatingArea,
  };
}

export interface AdminSettingsFormProps {
  settings: PlatformSettings;
  actorUserId: string;
  onSave: (input: AdminSettingsInput) => void;
  isSubmitting: boolean;
}

export function AdminSettingsForm({
  settings,
  actorUserId,
  onSave,
  isSubmitting,
}: AdminSettingsFormProps) {
  const {
    commissionRate,
    serviceFee,
    platformName,
    supportPhone,
    operatingArea,
  } = settings;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<AdminSettingsInput>({
    resolver: zodResolver(adminSettingsInputSchema),
    defaultValues: toInputValues(settings),
  });

  useEffect(() => {
    reset({
      commissionRate,
      serviceFee,
      platformName,
      supportPhone,
      operatingArea,
    });
  }, [
    commissionRate,
    operatingArea,
    platformName,
    reset,
    serviceFee,
    supportPhone,
  ]);

  const onSubmit = handleSubmit((values) => {
    onSave(values);
    reset(values);
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardContent className="p-5 sm:p-6">
          <CardTitle>Pengaturan Platform</CardTitle>
          <p className="mt-2 text-sm text-body">
            Perubahan tarif hanya berlaku untuk pesanan baru. Pesanan lama tetap
            memakai angka yang tersimpan saat pesanan dibuat.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Nama platform"
              autoComplete="organization"
              error={errors.platformName?.message}
              {...register("platformName")}
            />
            <TextInput
              label="Nomor bantuan"
              type="tel"
              autoComplete="tel"
              error={errors.supportPhone?.message}
              {...register("supportPhone")}
            />
            <TextInput
              label="Wilayah operasional"
              error={errors.operatingArea?.message}
              {...register("operatingArea")}
            />
            <TextInput
              label="Tarif komisi (%)"
              inputMode="decimal"
              hint="Persentase dari subtotal laundry, misalnya 10 atau 12,5."
              error={errors.commissionRate?.message}
              {...register("commissionRate", { setValueAs: parseDecimalInput })}
            />
            <TextInput
              label="Biaya layanan (Rp)"
              inputMode="numeric"
              hint="Bilangan bulat dalam Rupiah."
              error={errors.serviceFee?.message}
              {...register("serviceFee", { setValueAs: parseDecimalInput })}
            />
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => reset(toInputValues(settings))}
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
              {isSubmitting ? "Menyimpan..." : "Simpan Pengaturan"}
            </button>
          </div>
          <p className="mt-3 text-xs text-body">
            Pengaturan disimpan sebagai data demo pada perangkat ini. Sesi admin:{" "}
            {actorUserId}
          </p>
        </CardContent>
      </Card>
    </form>
  );
}

export function AdminSettings() {
  const { user, isReady } = useSession();
  const actorUserId = user?.role === "admin" ? user.id : null;
  const { data, isLoading, error, retry } = useAdminSettings(actorUserId);
  const mutations = useAdminMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();

  if (!isReady || isLoading) {
    return (
      <section className="space-y-5" role="status">
        <span className="sr-only">Memuat pengaturan...</span>
        <LoadingSkeleton className="h-80 rounded-card" />
      </section>
    );
  }

  if (error || !data) {
    return (
      <QueryErrorState
        message={error ?? "Pengaturan tidak tersedia."}
        onRetry={retry}
      />
    );
  }

  if (!actorUserId) {
    return (
      <EmptyState
        title="Akses admin diperlukan"
        description="Masuk sebagai admin untuk mengubah pengaturan platform."
      >
        <Link
          href="/login?next=/admin/settings"
          className={buttonStyles("primary")}
        >
          Masuk sebagai Admin
        </Link>
      </EmptyState>
    );
  }

  function handleSave(input: AdminSettingsInput) {
    if (!actorUserId) {
      return;
    }

    startTransition(() => {
      const result = mutations.updateSettings(actorUserId, input);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast("Pengaturan platform berhasil disimpan.", "success");
    });
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-medium text-primary-600">Mode Prototype</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-900 sm:text-3xl">
          Pengaturan Platform
        </h1>
        <p className="mt-2 text-sm text-body">
          Kelola tarif dan data demo ClairWash. Semua data hanya disimpan di browser.
        </p>
      </div>

      <AdminSettingsForm
        settings={data}
        actorUserId={actorUserId}
        onSave={handleSave}
        isSubmitting={isSubmitting}
      />
    </section>
  );
}
