"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { TextInput } from "@/components/ui/text-input";
import { Textarea } from "@/components/ui/textarea";
import { usePartnerProfile, usePartnerProfileMutation } from "@/hooks/use-partner-profile";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { PARTNER_IMAGE_OPTIONS } from "@/lib/constants/catalog";
import {
  parseBooleanInput,
  parseNumericInput,
} from "@/lib/utils/form-input";
import {
  partnerProfileFormSchema,
  partnerProfileInputSchema,
  type PartnerProfileFormValues,
} from "@/schemas/partner";

export function PartnerProfileForm() {
  const { user } = useSession();
  const actorUserId = user?.id ?? null;
  const { data, isLoading, error, retry } = usePartnerProfile(actorUserId);
  const updateProfile = usePartnerProfileMutation();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PartnerProfileFormValues>({
    resolver: zodResolver(partnerProfileFormSchema),
  });
  const lastSyncedUpdatedAt = useRef<string | null>(null);

  useEffect(() => {
    if (!data || data.updatedAt === lastSyncedUpdatedAt.current) {
      return;
    }

    lastSyncedUpdatedAt.current = data.updatedAt;
    reset({
      businessName: data.businessName,
      description: data.description,
      address: data.address,
      area: data.area,
      serviceAreas: data.serviceAreas.join(", "),
      phone: data.phone,
      operatingHours: data.operatingHours,
      minimumWeight: data.minimumWeight,
      deliveryFee: data.deliveryFee,
      pickupDeliveryAvailable: data.pickupDeliveryAvailable,
      dropoffPickupAvailable: data.dropoffPickupAvailable,
      isOpen: data.isOpen,
      imageUrl: data.imageUrl as PartnerProfileFormValues["imageUrl"],
    });
  }, [data, reset]);

  const onSubmit = handleSubmit((values) => {
    if (!actorUserId) {
      return;
    }

    const parsed = partnerProfileInputSchema.safeParse({
      ...values,
      serviceAreas: values.serviceAreas
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    });

    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message ?? "Profil tidak valid.",
        "error",
      );
      return;
    }

    startTransition(() => {
      const result = updateProfile(actorUserId, parsed.data);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast("Profil usaha berhasil disimpan.", "success");
    });
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-4" role="status">
        <span className="sr-only">Memuat profil usaha...</span>
        <LoadingSkeleton className="h-12 rounded-card" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </div>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  if (!data) {
    return (
      <EmptyState
        icon={Building2}
        title="Profil usaha tidak ditemukan"
        description="Akun ini belum terhubung ke mitra mana pun."
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-4">
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-body">Status usaha</p>
              <p
                className={`mt-1 text-sm font-semibold ${
                  data.isActive ? "text-completed" : "text-danger-600"
                }`}
              >
                {data.isActive ? "Aktif" : "Nonaktif"}
              </p>
            </div>
            <p className="text-xs text-body">
              Status aktif diatur oleh admin. Perubahan Anda pada profil tidak
              mengubah status tersebut.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <CardTitle>Informasi Usaha</CardTitle>
          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <TextInput
              label="Nama usaha"
              {...register("businessName")}
              error={errors.businessName?.message}
            />
            <Textarea
              label="Deskripsi"
              rows={3}
              {...register("description")}
              error={errors.description?.message}
            />
            <TextInput
              label="Alamat lengkap"
              {...register("address")}
              error={errors.address?.message}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Area utama"
                {...register("area")}
                error={errors.area?.message}
              />
              <TextInput
                label="Area layanan (pisahkan dengan koma)"
                {...register("serviceAreas")}
                error={errors.serviceAreas?.message}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Nomor telepon"
                {...register("phone")}
                error={errors.phone?.message}
              />
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-900">
                  Gambar usaha
                </span>
                <select
                  {...register("imageUrl")}
                  className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
                >
                  {PARTNER_IMAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Jam buka (HH:00 / HH:30)"
                {...register("operatingHours.open")}
                error={errors.operatingHours?.open?.message}
              />
              <TextInput
                label="Jam tutup (HH:00 / HH:30)"
                {...register("operatingHours.close")}
                error={errors.operatingHours?.close?.message}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Minimum berat (kg)"
                inputMode="decimal"
                {...register("minimumWeight", { setValueAs: parseNumericInput })}
                error={errors.minimumWeight?.message}
              />
              <TextInput
                label="Biaya antar (Rp)"
                inputMode="decimal"
                {...register("deliveryFee", { setValueAs: parseNumericInput })}
                error={errors.deliveryFee?.message}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-900">
                  Penjemputan & pengantaran
                </span>
                <select
                  {...register("pickupDeliveryAvailable", {
                    setValueAs: parseBooleanInput,
                  })}
                  className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
                >
                  <option value="true">Tersedia</option>
                  <option value="false">Tidak tersedia</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-navy-900">
                  Drop-off & ambil
                </span>
                <select
                  {...register("dropoffPickupAvailable", {
                    setValueAs: parseBooleanInput,
                  })}
                  className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
                >
                  <option value="true">Tersedia</option>
                  <option value="false">Tidak tersedia</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-navy-900">
                Status operasional hari ini
              </span>
              <select
                {...register("isOpen", {
                  setValueAs: parseBooleanInput,
                })}
                className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
              >
                <option value="true">Buka</option>
                <option value="false">Tutup</option>
              </select>
            </label>
            <Button
              type="submit"
              isLoading={isSubmitting}
              className="w-full"
            >
              Simpan Profil
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
