"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { CheckoutForm } from "@/components/customer/checkout-form";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { useCheckoutContext, useCreateOrder } from "@/hooks/use-checkout";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import type { CreateOrderInput } from "@/services/order.service";

export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isSubmitting, startTransition] = useTransition();
  const { showToast } = useToast();
  const { user, isReady: isSessionReady } = useSession();
  const createOrder = useCreateOrder();
  const partnerId = searchParams.get("partner") ?? "";
  const serviceId = searchParams.get("service");
  const { partnerDetail, addresses, commissionRate, isLoading, error, retry } =
    useCheckoutContext(partnerId, user?.id ?? null);

  if (!isSessionReady || isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat formulir pesanan...</span>
        <LoadingSkeleton className="h-9 w-1/3" />
        <LoadingSkeleton className="mt-6 h-96 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk memesan"
          description="Silakan masuk sebagai pelanggan terlebih dahulu sebelum membuat pesanan."
        >
          <Link href="/login?next=/laundry" className={buttonStyles("primary")}>
            Masuk
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (!partnerId) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Mitra belum dipilih"
          description="Pilih mitra dan layanan terlebih dahulu dari katalog sebelum melanjutkan pemesanan."
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Lihat Katalog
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

  if (!partnerDetail) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Mitra tidak ditemukan"
          description="Mitra yang dipilih sudah tidak aktif atau tidak tersedia. Silakan pilih mitra lain dari katalog."
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Lihat Katalog
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (partnerDetail.services.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Layanan tidak tersedia"
          description={`${partnerDetail.partner.businessName} belum memiliki layanan aktif yang dapat dipesan saat ini.`}
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Pilih Mitra Lain
          </Link>
        </EmptyState>
      </section>
    );
  }

  function submitOrder(input: CreateOrderInput) {
    startTransition(() => {
      const result = createOrder(input);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast(
        `Pesanan ${result.value.order.orderCode} berhasil dibuat.`,
        "success",
      );
      router.push(
        `/customer/checkout/confirmation?orderId=${encodeURIComponent(result.value.order.id)}`,
      );
    });
  }

  return (
    <CheckoutForm
      detail={partnerDetail}
      addresses={addresses}
      commissionRate={commissionRate}
      customer={user}
      initialServiceId={serviceId}
      isPending={isSubmitting}
      onError={(message) => showToast(message, "error")}
      onSubmitOrder={submitOrder}
    />
  );
}
