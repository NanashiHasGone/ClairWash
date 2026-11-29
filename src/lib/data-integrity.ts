import type { AppErrorCode } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { SCHEMA_VERSION } from "@/lib/storage/storage-migration";
import { calculatePrice } from "@/services/pricing.service";
import type { ClairWashData } from "@/types/entities";

export interface DataIntegrityProblem {
  code: AppErrorCode;
  message: string;
}

export function validateDataIntegrity(
  data: ClairWashData,
): Result<void, DataIntegrityProblem[]> {
  const problems: DataIntegrityProblem[] = [];
  const add = (code: AppErrorCode, message: string) => {
    problems.push({ code, message });
  };

  const ensureUnique = <T extends { id: string }>(
    items: T[],
    label: string,
  ) => {
    const ids = new Set<string>();
    for (const item of items) {
      if (ids.has(item.id)) {
        add("DATA_INTEGRITY", `${label} memiliki ID ganda: ${item.id}`);
      }
      ids.add(item.id);
    }
  };

  ensureUnique(data.users, "Pengguna");
  ensureUnique(data.partners, "Mitra");
  ensureUnique(data.services, "Layanan");
  ensureUnique(data.addresses, "Alamat");
  ensureUnique(data.orders, "Pesanan");

  const emails = new Set<string>();
  for (const user of data.users) {
    if (emails.has(user.email)) {
      add("DATA_INTEGRITY", `Email ganda: ${user.email}`);
    }
    emails.add(user.email);
  }

  for (const credential of data.credentials) {
    if (!data.users.some((user) => user.id === credential.userId)) {
      add("DATA_INTEGRITY", `Kredensial ${credential.id} tidak memiliki pengguna.`);
    }
  }

  for (const partner of data.partners) {
    const owner = data.users.find((user) => user.id === partner.ownerId);
    if (!owner || owner.role !== "partner") {
      add("DATA_INTEGRITY", `Mitra ${partner.businessName} tidak memiliki pemilik sah.`);
    }
  }

  for (const service of data.services) {
    if (!data.partners.some((partner) => partner.id === service.partnerId)) {
      add("DATA_INTEGRITY", `Layanan ${service.name} tidak memiliki mitra.`);
    }
  }

  for (const address of data.addresses) {
    if (!data.users.some((user) => user.id === address.customerId)) {
      add("DATA_INTEGRITY", `Alamat ${address.id} tidak memiliki pelanggan.`);
    }
  }

  for (const order of data.orders) {
    const customer = data.users.find((user) => user.id === order.customerId);
    const partner = data.partners.find((item) => item.id === order.partnerId);
    const service = data.services.find((item) => item.id === order.serviceId);

    if (!customer || customer.role !== "customer") {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} tidak memiliki pelanggan.`);
    }
    if (!partner) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} tidak memiliki mitra.`);
    }
    if (!service || service.partnerId !== order.partnerId) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} memiliki layanan tidak cocok.`);
    }
    if (!/^CW-\d{8}-\d{4}$/.test(order.orderCode)) {
      add("DATA_INTEGRITY", `Kode pesanan ${order.orderCode} tidak valid.`);
    }

    if (
      customer &&
      (order.customerNameSnapshot !== customer.fullName ||
        order.customerPhoneSnapshot !== customer.phone)
    ) {
      add("DATA_INTEGRITY", `Snapshot pelanggan ${order.orderCode} tidak cocok.`);
    }
    if (partner && order.partnerNameSnapshot !== partner.businessName) {
      add("DATA_INTEGRITY", `Snapshot mitra ${order.orderCode} tidak cocok.`);
    }
    if (
      service &&
      (order.serviceNameSnapshot !== service.name ||
        order.serviceTypeSnapshot !== service.type ||
        order.pricePerKgSnapshot !== service.pricePerKg ||
        order.minimumChargeKgSnapshot !== service.minimumChargeKg)
    ) {
      add("DATA_INTEGRITY", `Snapshot layanan ${order.orderCode} tidak cocok.`);
    }

    const expected = calculatePrice({
      pricePerKg: order.pricePerKgSnapshot,
      minimumChargeKg: order.minimumChargeKgSnapshot,
      estimatedWeightKg: order.estimatedWeightKg,
      fulfillmentMethod: order.fulfillmentMethod,
      deliveryFee: partner?.deliveryFee ?? order.deliveryFee,
      commissionRate: order.commissionRateSnapshot,
    });

    if (
      order.billableWeightKg !== expected.billableWeightKg ||
      order.laundrySubtotal !== expected.laundrySubtotal ||
      order.deliveryFee !== expected.deliveryFee ||
      order.totalPrice !== expected.totalPrice ||
      order.commissionAmount !== expected.commissionAmount ||
      order.partnerNetAmount !== expected.partnerNetAmount
    ) {
      add("DATA_INTEGRITY", `Perhitungan harga ${order.orderCode} tidak cocok.`);
    }

    if (
      order.fulfillmentMethod === "pickup_delivery" &&
      (!order.pickupAddress || !order.scheduledAt)
    ) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} kekurangan alamat atau jadwal.`);
    }
    if (order.fulfillmentMethod === "dropoff_pickup" && order.deliveryFee !== 0) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} seharusnya tanpa biaya antar.`);
    }

    const history = data.orderHistory
      .filter((item) => item.orderId === order.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    if (history.length === 0) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} tidak memiliki riwayat status.`);
    } else {
      if (
        history[0].previousStatus !== null ||
        history[0].newStatus !== "pending_partner_confirmation"
      ) {
        add("DATA_INTEGRITY", `Riwayat ${order.orderCode} tidak dimulai dengan benar.`);
      }
      if (history[0].createdAt !== order.createdAt) {
        add("DATA_INTEGRITY", `Waktu pembuatan ${order.orderCode} tidak cocok.`);
      }
      for (let index = 1; index < history.length; index += 1) {
        if (history[index].previousStatus !== history[index - 1].newStatus) {
          add("DATA_INTEGRITY", `Riwayat ${order.orderCode} tidak berurutan.`);
        }
      }
      if (history[history.length - 1].newStatus !== order.status) {
        add("DATA_INTEGRITY", `Status akhir ${order.orderCode} tidak cocok.`);
      }
    }

    const payments = data.payments.filter((item) => item.orderId === order.id);

    if (payments.length !== 1) {
      add("DATA_INTEGRITY", `Pesanan ${order.orderCode} harus memiliki satu pembayaran.`);
    } else {
      const payment = payments[0];
      if (
        payment.amount !== order.totalPrice ||
        payment.method !== order.paymentMethod ||
        payment.status !== order.paymentStatus
      ) {
        add("DATA_INTEGRITY", `Pembayaran ${order.orderCode} tidak cocok.`);
      }
      if (
        order.status === "completed" &&
        order.paymentMethod === "cash" &&
        payment.status !== "paid"
      ) {
        add("DATA_INTEGRITY", `Pesanan tunai selesai ${order.orderCode} belum dibayar.`);
      }
      if (
        (order.status === "rejected" || order.status === "cancelled") &&
        order.paymentStatus === "paid"
      ) {
        add("DATA_INTEGRITY", `Pesanan ${order.orderCode} harus direfund.`);
      }
      if (
        payment.status === "paid" &&
        order.paymentMethod === "digital_simulated" &&
        !payment.reference
      ) {
        add("DATA_INTEGRITY", `Pembayaran digital ${order.orderCode} tanpa referensi.`);
      }
    }
  }

  if (data.meta.schemaVersion !== SCHEMA_VERSION) {
    add("DATA_INTEGRITY", "Versi skema data tidak didukung.");
  }
  if (data.meta.orderCounter < data.orders.length) {
    add("DATA_INTEGRITY", "Nomor urut pesanan tidak valid.");
  }
  if (data.settings.commissionRate < 0) {
    add("DATA_INTEGRITY", "Tarif komisi tidak valid.");
  }

  return problems.length === 0
    ? ok(undefined)
    : err(problems);
}
