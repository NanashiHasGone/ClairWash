"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";
import { Textarea } from "@/components/ui/textarea";
import { addressInputSchema, type AddressInput } from "@/schemas/address";
import type { Address } from "@/types/entities";

interface AddressFormProps {
  initial?: Address | null;
  isSubmitting: boolean;
  onSubmit: (input: AddressInput) => void;
  onCancel: () => void;
}

export function AddressForm({
  initial,
  isSubmitting,
  onSubmit,
  onCancel,
}: AddressFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressInput>({
    resolver: zodResolver(addressInputSchema),
    defaultValues: {
      label: initial?.label ?? "",
      recipientName: initial?.recipientName ?? "",
      phone: initial?.phone ?? "",
      fullAddress: initial?.fullAddress ?? "",
      notes: initial?.notes ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-card border border-line-200 bg-white p-5 sm:p-6"
    >
      <h3 className="text-lg font-semibold text-navy-900">
        {initial ? "Ubah Alamat" : "Tambah Alamat Baru"}
      </h3>
      <p className="mt-1 text-sm text-body">
        Isi data penerima dan alamat lengkap di Palangka Raya.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Label alamat"
          placeholder="Contoh: Kos, Rumah, Kantor"
          error={errors.label?.message}
          {...register("label")}
        />
        <TextInput
          label="Nama penerima"
          autoComplete="name"
          placeholder="Nama sesuai identitas"
          error={errors.recipientName?.message}
          {...register("recipientName")}
        />
        <TextInput
          label="Nomor telepon"
          type="tel"
          autoComplete="tel"
          placeholder="08xxxxxxxxxx"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <div className="sm:col-span-2">
          <TextInput
            label="Alamat lengkap"
            autoComplete="street-address"
            placeholder="Jalan, nomor, kelurahan, kecamatan"
            error={errors.fullAddress?.message}
            {...register("fullAddress")}
          />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            label="Catatan (opsional)"
            placeholder="Contoh: dekat gerbang, pagi hari saja"
            error={errors.notes?.message}
            {...register("notes")}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan Alamat"}
        </Button>
      </div>
    </form>
  );
}
