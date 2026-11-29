"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { OrderConfirmation } from "@/components/customer/order-confirmation";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import {
  useOrderForCustomer,
  usePaymentForOrder,
  usePaymentSimulation,
} from "@/hooks/use-checkout";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";

export function CheckoutConfirmationView() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { user, isReady: isSessionReady } = useSession();
  const [isSimulating, startTransition] = useTransition();
  const orderId = searchParams.get("orderId") ?? "";
  const orderQuery = useOrderForCustomer(orderId, user?.id ?? null);
  const paymentQuery = usePaymentForOrder(
    orderId,
    Boolean(orderQuery.data && user),
  );
  const simulatePayment = usePaymentSimulation();

  if (
    !isSessionReady ||
    orderQuery.isLoading ||
    (orderQuery.data && paymentQuery.isLoading)
  ) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8" role="status">
        <span className="sr-only">Memuat konfirmasi pesanan...</span>
        <LoadingSkeleton className="h-16 w-full" />
        <LoadingSkeleton className="mt-6 h-80 w-full" />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Masuk untuk melihat pesanan"
          description="Silakan masuk sebagai pelanggan untuk melihat konfirmasi pesanan Anda."
        >
          <Link href="/login?next=/customer/checkout" className={buttonStyles("primary")}>
            Masuk
          </Link>
        </EmptyState>
      </section>
    );
  }

  if (orderQuery.error || paymentQuery.error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <QueryErrorState
          message={orderQuery.error ?? paymentQuery.error ?? ""}
          onRetry={() => {
            orderQuery.retry();
            paymentQuery.retry();
          }}
        />
      </section>
    );
  }

  if (!orderQuery.data) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Pesanan tidak ditemukan"
          description="Pesanan yang Anda cari tidak tersedia atau bukan milik akun ini."
        >
          <Link href="/laundry" className={buttonStyles("primary")}>
            Cari Laundry
          </Link>
        </EmptyState>
      </section>
    );
  }

  const order = orderQuery.data;

  function simulate() {
    startTransition(() => {
      const result = simulatePayment(order.id);

      if (!result.ok) {
        showToast(result.error.message, "error");
        return;
      }

      showToast("Simulasi pembayaran berhasil. Pesanan telah lunas.", "success");
    });
  }

  return (
    <OrderConfirmation
      order={order}
      payment={paymentQuery.data ?? null}
      isSimulating={isSimulating}
      onSimulatePayment={simulate}
    />
  );
}
