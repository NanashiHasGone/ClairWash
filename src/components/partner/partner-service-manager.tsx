"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Wrench } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { TextInput } from "@/components/ui/text-input";
import { Textarea } from "@/components/ui/textarea";
import { usePartnerServiceMutations, usePartnerServices } from "@/hooks/use-partner-services";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { SERVICE_TYPE_LABELS } from "@/lib/constants/catalog";
import { formatRupiah } from "@/lib/utils/currency";
import {
  parseBooleanInput,
  parseNumericInput,
} from "@/lib/utils/form-input";
import {
  serviceInputSchema,
  type ServiceInput,
} from "@/schemas/service";
import { SERVICE_TYPES, type LaundryService } from "@/types/entities";

const emptyForm: ServiceInput = {
  name: "",
  type: "wash_only",
  description: "",
  pricePerKg: 0,
  minimumChargeKg: 1,
  estimatedHours: 1,
  isActive: true,
};

export function PartnerServiceManager() {
  const { user } = useSession();
  const actorUserId = user?.id ?? null;
  const { data, isLoading, error, retry } = usePartnerServices(actorUserId);
  const { createService, updateService, setServiceActive } =
    usePartnerServiceMutations();
  const { showToast } = useToast();
  const [isSubmitting, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<LaundryService | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceInput>({
    resolver: zodResolver(serviceInputSchema),
    defaultValues: emptyForm,
  });
  const lastSyncedServiceId = useRef<string | null>(null);

  const services = useMemo(() => data ?? [], [data]);
  const editingService = services.find((item) => item.id === editingId) ?? null;

  useEffect(() => {
    if (editingService && editingService.id !== lastSyncedServiceId.current) {
      lastSyncedServiceId.current = editingService.id;
      reset({
        name: editingService.name,
        type: editingService.type,
        description: editingService.description,
        pricePerKg: editingService.pricePerKg,
        minimumChargeKg: editingService.minimumChargeKg,
        estimatedHours: editingService.estimatedHours,
        isActive: editingService.isActive,
      });
    }
  }, [editingService, reset]);

  const onSubmit = handleSubmit((values) => {
    if (!actorUserId) {
      return;
    }

    startTransition(() => {
      const result = editingId
        ? updateService(actorUserId, editingId, values)
        : createService(actorUserId, values);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        editingId
          ? "Layanan berhasil diperbarui."
          : "Layanan berhasil ditambahkan.",
        "success",
      );
      setEditingId(null);
      reset(emptyForm);
    });
  });

  const confirmToggle = useCallback(() => {
    if (!actorUserId || !toggleTarget) {
      return;
    }

    const target = toggleTarget;

    startTransition(() => {
      const result = setServiceActive(
        actorUserId,
        target.id,
        !target.isActive,
      );

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        target.isActive
          ? "Layanan diarsipkan dan tidak tampil di katalog."
          : "Layanan diaktifkan kembali.",
        "success",
      );
      setToggleTarget(null);
    });
  }, [actorUserId, setServiceActive, showToast, toggleTarget]);

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]" role="status">
        <span className="sr-only">Memuat layanan...</span>
        <LoadingSkeleton className="h-96 rounded-card" />
        <LoadingSkeleton className="h-96 rounded-card" />
      </div>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {services.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="Belum ada layanan"
            description="Tambahkan layanan pertama agar usaha Anda tampil di katalog pelanggan."
          />
        ) : (
          services.map((service) => (
            <Card key={service.id}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy-900">{service.name}</p>
                    <p className="mt-1 text-xs text-body">
                      {SERVICE_TYPE_LABELS[service.type]} · {formatRupiah(service.pricePerKg)}/kg
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      service.isActive
                        ? "bg-completed-bg text-completed-ink"
                        : "bg-refunded-bg text-refunded-ink"
                    }`}
                  >
                    {service.isActive ? "Aktif" : "Diarsipkan"}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-body">
                  {service.description || "Belum ada deskripsi layanan."}
                </p>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-body">
                  <div>
                    <dt className="sr-only">Minimum tagihan</dt>
                    <dd>Min. {service.minimumChargeKg} kg</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Estimasi</dt>
                    <dd>Estimasi {service.estimatedHours} jam</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(service.id)}
                    className={buttonStyles("secondary", "sm")}
                  >
                    <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => setToggleTarget(service)}
                    className={buttonStyles("secondary", "sm")}
                  >
                    {service.isActive ? "Arsipkan" : "Aktifkan"}
                  </button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <CardTitle>
            {editingId ? "Ubah Layanan" : "Tambah Layanan"}
          </CardTitle>
          <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
            <TextInput
              label="Nama layanan"
              {...register("name")}
              error={errors.name?.message}
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-navy-900">
                Jenis layanan
              </span>
              <select
                {...register("type")}
                className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
              >
                {SERVICE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {SERVICE_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
            <Textarea
              label="Deskripsi"
              rows={3}
              {...register("description")}
              error={errors.description?.message}
            />
            <TextInput
              label="Harga per kg (Rp)"
              inputMode="decimal"
              {...register("pricePerKg", { setValueAs: parseNumericInput })}
              error={errors.pricePerKg?.message}
            />
            <TextInput
              label="Minimum tagihan (kg)"
              inputMode="decimal"
              {...register("minimumChargeKg", { setValueAs: parseNumericInput })}
              error={errors.minimumChargeKg?.message}
            />
            <TextInput
              label="Estimasi pengerjaan (jam)"
              inputMode="decimal"
              {...register("estimatedHours", { setValueAs: parseNumericInput })}
              error={errors.estimatedHours?.message}
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-navy-900">
                Status layanan
              </span>
              <select
                {...register("isActive", { setValueAs: parseBooleanInput })}
                className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900"
              >
                <option value="true">Aktif</option>
                <option value="false">Nonaktif</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isSubmitting || !actorUserId}
                className={buttonStyles("primary", "sm")}
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                {editingId ? "Simpan Perubahan" : "Tambah Layanan"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    reset(emptyForm);
                  }}
                  className={buttonStyles("ghost", "sm")}
                >
                  Batalkan Edit
                </button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={toggleTarget !== null}
        title={toggleTarget?.isActive ? "Arsipkan layanan?" : "Aktifkan layanan?"}
        description={
          toggleTarget?.isActive
            ? "Layanan tidak tampil di katalog untuk pesanan baru. Pesanan lama tetap memakai snapshot yang sudah dibekukan."
            : "Layanan akan kembali tampil di katalog pelanggan."
        }
        confirmLabel={toggleTarget?.isActive ? "Arsipkan" : "Aktifkan"}
        showNote={false}
        isSubmitting={isSubmitting}
        onConfirm={confirmToggle}
        onClose={() => setToggleTarget(null)}
      />
    </div>
  );
}
