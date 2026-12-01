"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CreditCard, Wallet } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CompactPriceSummary, PriceSummary } from "@/components/customer/price-summary";
import { WeightEstimator } from "@/components/customer/weight-estimator";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { TextInput } from "@/components/ui/text-input";
import { Textarea } from "@/components/ui/textarea";
import {
  FULFILLMENT_METHOD_LABELS,
  PAYMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
} from "@/lib/constants/catalog";
import {
  formatDateTime,
  formatJakartaDateTimeInput,
  parseJakartaDateTimeInput,
} from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import { parseWeightInput } from "@/lib/utils/number-input";
import {
  checkoutFormSchema,
  type CheckoutFormInput,
} from "@/schemas/order";
import type { CreateOrderInput } from "@/services/order.service";
import { FULFILLMENT_METHODS, PAYMENT_METHODS } from "@/types/entities";
import type {
  Address,
  FulfillmentMethod,
  Partner,
  User,
} from "@/types/entities";
import type { PartnerDetail } from "@/services/partner.service";

const STEPS = [
  { id: 1, label: "Layanan & berat" },
  { id: 2, label: "Penyerahan & jadwal" },
  { id: 3, label: "Pembayaran" },
] as const;

type Step = (typeof STEPS)[number]["id"];

interface CheckoutFormProps {
  detail: PartnerDetail;
  addresses: Address[];
  commissionRate: number;
  customer: User;
  initialServiceId: string | null;
  isPending: boolean;
  onError: (message: string) => void;
  onSubmitOrder: (input: CreateOrderInput) => void;
}

function availableMethods(partner: Partner): FulfillmentMethod[] {
  return FULFILLMENT_METHODS.filter((method) =>
    method === "pickup_delivery"
      ? partner.pickupDeliveryAvailable
      : partner.dropoffPickupAvailable,
  );
}

function addressLabel(address: Address | undefined): string {
  if (!address) {
    return "-";
  }
  return `${address.recipientName} · ${address.fullAddress}`;
}

export function CheckoutForm({
  detail,
  addresses,
  commissionRate,
  customer,
  initialServiceId,
  isPending,
  onError,
  onSubmitOrder,
}: CheckoutFormProps) {
  const { partner, services } = detail;
  const methods = availableMethods(partner);
  const defaultMethod = methods[0] ?? "pickup_delivery";
  const presetService = services.find((service) => service.id === initialServiceId);
  const [step, setStep] = useState<Step>(1);
  const [isWeightEstimatorOpen, setIsWeightEstimatorOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      partnerId: partner.id,
      serviceId: presetService?.id ?? services[0]?.id ?? "",
      weightInput: "",
      fulfillmentMethod: defaultMethod,
      addressMode: "saved",
      addressId: addresses[0]?.id ?? "",
      recipientName: customer.fullName,
      phone: customer.phone,
      fullAddress: "",
      addressNotes: "",
      scheduledAt: formatJakartaDateTimeInput(new Date(), 1, 10),
      notes: "",
      paymentMethod: "digital_simulated",
    },
  });

  const serviceId = useWatch({ control, name: "serviceId" });
  const weightInput = useWatch({ control, name: "weightInput" });
  const fulfillmentMethod = useWatch({ control, name: "fulfillmentMethod" });
  const addressMode = useWatch({ control, name: "addressMode" });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });
  const addressId = useWatch({ control, name: "addressId" });
  const newAddress = useWatch({ control, name: "fullAddress" });
  const scheduledAtInput = useWatch({ control, name: "scheduledAt" });
  const selectedService = services.find((service) => service.id === serviceId);
  const selectedAddress = addresses.find((address) => address.id === addressId);
  const needsPickupDetails = fulfillmentMethod === "pickup_delivery";
  const summaryProps = {
    service: selectedService,
    partner,
    weightInput,
    fulfillmentMethod,
    commissionRate,
  };

  async function goNext() {
    const fields: (keyof CheckoutFormInput)[] =
      step === 1
        ? ["serviceId", "weightInput"]
        : ["addressMode", "addressId", "recipientName", "phone", "fullAddress", "scheduledAt"];

    const valid = await trigger(fields);

    if (valid) {
      setStep((current) => (current + 1) as Step);
    }
  }

  const submit = handleSubmit((values) => {
    const weight = parseWeightInput(values.weightInput);

    if (weight === null) {
      onError("Berat estimasi harus berupa angka, misalnya 3,4.");
      return;
    }

    let scheduledAt: string | undefined;

    if (values.fulfillmentMethod === "pickup_delivery") {
      scheduledAt = parseJakartaDateTimeInput(values.scheduledAt ?? "") ?? undefined;

      if (!scheduledAt) {
        onError("Jadwal penjemputan tidak valid.");
        return;
      }
    }

    const input: CreateOrderInput = {
      customerId: customer.id,
      partnerId: values.partnerId,
      serviceId: values.serviceId,
      estimatedWeightKg: weight,
      fulfillmentMethod: values.fulfillmentMethod,
      paymentMethod: values.paymentMethod,
      ...(values.fulfillmentMethod === "pickup_delivery"
        ? values.addressMode === "saved"
          ? { addressId: values.addressId }
          : {
              pickupAddress: {
                recipientName: values.recipientName ?? customer.fullName,
                phone: values.phone ?? customer.phone,
                fullAddress: values.fullAddress ?? "",
                ...(values.addressNotes ? { notes: values.addressNotes } : {}),
              },
            }
        : {}),
      ...(scheduledAt ? { scheduledAt } : {}),
      ...(values.notes ? { notes: values.notes } : {}),
    };

    onSubmitOrder(input);
  });

  const nextLabel = step === 1 ? "Lanjut ke penyerahan" : "Lanjut ke pembayaran";

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">
        Buat pesanan
      </h1>
      <p className="mt-2 text-sm text-body">
        Pesanan ke {partner.businessName}. Harga dihitung otomatis oleh sistem.
      </p>

      <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="Langkah pemesanan">
        {STEPS.map((item) => (
          <li
            key={item.id}
            aria-current={step === item.id ? "step" : undefined}
            className={`rounded-control border px-3 py-2 text-xs font-semibold sm:text-sm ${
              step === item.id
                ? "border-primary-600 bg-primary-50 text-primary-700"
                : step > item.id
                  ? "border-primary-100 bg-white text-primary-600"
                  : "border-line-200 bg-white text-body"
            }`}
          >
            <span className="mr-1.5">
              {step > item.id ? <Check aria-hidden="true" className="inline h-4 w-4" /> : item.id}
            </span>
            {item.label}
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form onSubmit={submit} noValidate className="space-y-6">
          <Card>
            <CardContent className="p-5 sm:p-6">
              {step === 1 ? (
                <>
                  <CardTitle>Langkah 1 · Layanan dan berat</CardTitle>
                  <p className="mt-1 text-sm text-body">
                    Pilih layanan dan estimasi berat cucian Anda.
                  </p>
                  <fieldset className="mt-5 space-y-3">
                    <legend className="mb-2 text-sm font-medium text-navy-900">
                      Layanan
                    </legend>
                    {services.map((service) => (
                      <label
                        key={service.id}
                        className="flex cursor-pointer items-start gap-3 rounded-control border border-line-200 p-4 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50"
                      >
                        <input
                          type="radio"
                          value={service.id}
                          {...register("serviceId")}
                          className="mt-1 h-4 w-4 accent-primary-600"
                        />
                        <span className="flex-1">
                          <span className="block font-semibold text-navy-900">
                            {service.name}
                          </span>
                          <span className="mt-1 block text-xs text-body">
                            {SERVICE_TYPE_LABELS[service.type]} · {formatRupiah(service.pricePerKg)}/kg ·
                            minimum {service.minimumChargeKg} kg
                          </span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  {errors.serviceId ? (
                    <p role="alert" className="mt-2 text-xs text-rejected">
                      {errors.serviceId.message}
                    </p>
                  ) : null}

                  <div className="mt-5">
                    <TextInput
                      label="Estimasi berat (kg)"
                      type="text"
                      inputMode="decimal"
                      placeholder="3,4"
                      hint="Boleh memakai koma atau titik. Berat tagihan dibulatkan ke atas atau mengikuti minimum layanan. Harga akhir mengikuti berat timbangan mitra."
                      error={errors.weightInput?.message}
                      {...register("weightInput")}
                    />
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-body">
                      <span>Tidak tahu beratnya?</span>
                      <button
                        type="button"
                        onClick={() => setIsWeightEstimatorOpen(true)}
                        className="font-semibold text-primary-600 underline hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                      >
                        Buka kalkulator pakaian
                      </button>
                    </div>
                    <WeightEstimator
                      isOpen={isWeightEstimatorOpen}
                      onOpenChange={setIsWeightEstimatorOpen}
                      onApply={(value) =>
                        setValue("weightInput", value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                    />
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <CardTitle>Langkah 2 · Penyerahan dan jadwal</CardTitle>
                  <p className="mt-1 text-sm text-body">
                    Nama dan telepon diisi dari akun Anda: {customer.fullName} ·{" "}
                    {customer.phone}
                  </p>
                  <fieldset className="mt-5">
                    <legend className="mb-2 text-sm font-medium text-navy-900">
                      Metode penyerahan
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {methods.map((method) => (
                        <label
                          key={method}
                          className="flex cursor-pointer items-center gap-3 rounded-control border border-line-200 p-3 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50"
                        >
                          <input
                            type="radio"
                            value={method}
                            {...register("fulfillmentMethod")}
                            className="h-4 w-4 accent-primary-600"
                          />
                          {FULFILLMENT_METHOD_LABELS[method]}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {needsPickupDetails ? (
                    <>
                      <fieldset className="mt-5">
                        <legend className="mb-2 text-sm font-medium text-navy-900">
                          Alamat penjemputan
                        </legend>
                        <div className="flex flex-wrap gap-4 text-sm">
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              value="saved"
                              {...register("addressMode")}
                              className="h-4 w-4 accent-primary-600"
                            />
                            Alamat tersimpan
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              value="new"
                              {...register("addressMode")}
                              className="h-4 w-4 accent-primary-600"
                            />
                            Alamat baru
                          </label>
                        </div>
                      </fieldset>

                      {addressMode === "saved" ? (
                        <div className="mt-4">
                          <label
                            htmlFor="addressId"
                            className="mb-1.5 block text-sm font-medium text-navy-900"
                          >
                            Pilih alamat
                          </label>
                          <select
                            id="addressId"
                            {...register("addressId")}
                            className="min-h-11 w-full rounded-control border border-line-200 bg-white px-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600 focus-visible:ring-2 focus-visible:ring-primary-100"
                          >
                            {addresses.length === 0 ? (
                              <option value="">Belum ada alamat tersimpan</option>
                            ) : (
                              addresses.map((address) => (
                                <option key={address.id} value={address.id}>
                                  {addressLabel(address)}
                                </option>
                              ))
                            )}
                          </select>
                          {errors.addressId ? (
                            <p role="alert" className="mt-1.5 text-xs text-rejected">
                              {errors.addressId.message}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <div className="mt-4 space-y-4">
                          <TextInput
                            label="Nama penerima"
                            autoComplete="name"
                            error={errors.recipientName?.message}
                            {...register("recipientName")}
                          />
                          <TextInput
                            label="Nomor telepon"
                            type="tel"
                            autoComplete="tel"
                            error={errors.phone?.message}
                            {...register("phone")}
                          />
                          <TextInput
                            label="Alamat lengkap"
                            autoComplete="street-address"
                            placeholder="Jalan, nomor, kelurahan, kota"
                            error={errors.fullAddress?.message}
                            {...register("fullAddress")}
                          />
                          <Textarea
                            label="Catatan alamat"
                            placeholder="Contoh: dekat gerbang"
                            error={errors.addressNotes?.message}
                            {...register("addressNotes")}
                          />
                        </div>
                      )}

                      <div className="mt-4">
                        <TextInput
                          label="Jadwal penjemputan"
                          type="datetime-local"
                          hint={`Jam operasional mitra ${partner.operatingHours.open} - ${partner.operatingHours.close} zona waktu Palangka Raya.`}
                          error={errors.scheduledAt?.message}
                          {...register("scheduledAt")}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="mt-4 rounded-control bg-surface-50 p-4 text-sm text-body">
                      Serahkan cucian ke mitra setelah pesanan dibuat. Alamat dan
                      jadwal penjemputan tidak diperlukan untuk metode ini.
                    </p>
                  )}

                  <div className="mt-5">
                    <Textarea
                      label="Catatan untuk mitra"
                      placeholder="Contoh: jangan gunakan pewangi"
                      error={errors.notes?.message}
                      {...register("notes")}
                    />
                  </div>
                </>
              ) : null}

              {step === 3 ? (
                <>
                  <CardTitle>Langkah 3 · Pembayaran dan konfirmasi</CardTitle>
                  <p className="mt-1 text-sm text-body">
                    Periksa kembali pesanan sebelum dibuat.
                  </p>
                  <fieldset className="mt-5 space-y-3">
                    <legend className="mb-2 text-sm font-medium text-navy-900">
                      Metode pembayaran
                    </legend>
                    {PAYMENT_METHODS.map((method) => (
                      <label
                        key={method}
                        className="flex cursor-pointer items-start gap-3 rounded-control border border-line-200 p-4 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50"
                      >
                        <input
                          type="radio"
                          value={method}
                          {...register("paymentMethod")}
                          className="mt-0.5 h-4 w-4 accent-primary-600"
                        />
                        <span className="flex items-start gap-2">
                          {method === "cash" ? (
                            <Wallet aria-hidden="true" className="h-4 w-4 text-primary-600" />
                          ) : (
                            <CreditCard aria-hidden="true" className="h-4 w-4 text-primary-600" />
                          )}
                          {PAYMENT_METHOD_LABELS[method]}
                        </span>
                      </label>
                    ))}
                  </fieldset>

                  <dl className="mt-6 space-y-2 rounded-control bg-surface-50 p-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-body">Mitra</dt>
                      <dd className="text-right font-medium text-navy-900">
                        {partner.businessName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-body">Layanan</dt>
                      <dd className="text-right font-medium text-navy-900">
                        {selectedService?.name ?? "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-body">Berat estimasi</dt>
                      <dd className="text-right font-medium text-navy-900">
                        {weightInput || "-"} kg
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-body">Penyerahan</dt>
                      <dd className="text-right font-medium text-navy-900">
                        {FULFILLMENT_METHOD_LABELS[fulfillmentMethod]}
                      </dd>
                    </div>
                    {needsPickupDetails ? (
                      <>
                        <div className="flex justify-between gap-3">
                          <dt className="text-body">Alamat</dt>
                          <dd className="max-w-[60%] text-right font-medium text-navy-900">
                            {addressMode === "saved"
                              ? addressLabel(selectedAddress)
                              : newAddress}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-body">Jadwal</dt>
                          <dd className="text-right font-medium text-navy-900">
                            {formatDateTime(scheduledAtInput ?? "")}
                          </dd>
                        </div>
                      </>
                    ) : null}
                    <div className="flex justify-between gap-3">
                      <dt className="text-body">Pembayaran</dt>
                      <dd className="text-right font-medium text-navy-900">
                        {PAYMENT_METHOD_LABELS[paymentMethod]}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs text-body">
                    Pesanan dibuat dengan status menunggu konfirmasi mitra. Pembayaran
                    digital dapat disimulasikan setelah pesanan dibuat. Total di
                    atas dapat berubah setelah mitra menimbang cucian.
                  </p>
                </>
              ) : null}
            </CardContent>
          </Card>

          <div className="space-y-3">
            <CompactPriceSummary {...summaryProps} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep((current) => (current - 1) as Step)}
                  disabled={isPending}
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  Kembali
                </Button>
              ) : (
                <span />
              )}
              {step < 3 ? (
                <Button type="button" onClick={goNext}>
                  {nextLabel}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" isLoading={isPending}>
                  Buat Pesanan
                </Button>
              )}
            </div>
          </div>
        </form>

        <aside className="h-fit lg:sticky lg:top-24">
          <PriceSummary {...summaryProps} />
        </aside>
      </div>

      <p className="mt-6">
        <Link href="/laundry" className={buttonStyles("ghost")}>
          Kembali ke katalog
        </Link>
      </p>
    </section>
  );
}
