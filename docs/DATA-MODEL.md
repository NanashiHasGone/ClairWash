# DATA-MODEL

Dokumen ini mencatat keputusan model data ClairWash yang berlaku sejak Fase 6. Jika bertentangan dengan `docs/SPEC.md`, `docs/SPEC.md` yang berlaku untuk angka, status, dan seed.

## Snapshot pesanan

Nilai berikut dibekukan ketika pesanan dibuat dan merupakan catatan historis murni:

- `serviceNameSnapshot`
- `serviceTypeSnapshot`
- `pricePerKgSnapshot`
- `minimumChargeKgSnapshot`
- `commissionRateSnapshot`
- `partnerNameSnapshot`
- `deliveryFee` pada pesanan

Perubahan pada `LaundryService` (nama, jenis, harga per kg, minimum tagihan, status aktif) maupun perubahan pada `Partner` (nama usaha, biaya antar, profil) tidak boleh menimpa snapshot tersebut dan tidak boleh mengubah pesanan lama. Pesanan baru selalu memakai nilai layanan dan mitra yang berlaku saat pemesanan.

Pengecualian tunggal: `customerNameSnapshot` dan `customerPhoneSnapshot` mengikuti profil pelanggan terbaru melalui `order.service.syncCustomerSnapshots`, karena validator integritas memerlukan identitas pelanggan yang konsisten. `pickupAddress`, riwayat status, pembayaran, dan seluruh angka hasil perhitungan tetap dibekukan.

`validateDataIntegrity` memeriksa konsistensi internal pesanan dengan menghitung ulang dari snapshot yang tersimpan, bukan dari data layanan atau mitra yang sedang berubah. Pemeriksaan relasi `serviceId` tetap memastikan layanan masih memiliki mitra yang sama.

## Pendapatan dan statistik

Hanya pesanan dengan status `completed` yang dihitung sebagai pendapatan dan transaksi:

- Bruto = jumlah `totalPrice`
- Komisi platform = jumlah `commissionAmount`
- Pendapatan bersih laundry = jumlah `partnerNetAmount`
- Biaya antar = jumlah `deliveryFee`, dilaporkan terpisah

Semua angka berasal dari snapshot pesanan; tidak dihitung ulang dengan tarif komisi atau harga layanan terkini. Fungsi agregasi murni berada di `src/services/pricing.service.ts`.

## Mitra nonaktif

`Partner.isActive` diatur admin. Mitra nonaktif tidak tampil di katalog dan `createOrder` menolak pesanan baru untuk mitra tersebut. Mitra nonaktif tetap dapat menyelesaikan pesanan yang sudah berjalan; transisi status tidak memeriksa `isActive`.

## Batasan prototype

Beberapa operasi melakukan beberapa penulisan repository tanpa transaksi atau rollback: pembuatan pesanan, transisi status, dan sinkronisasi identitas pelanggan. Ini diterima sebagai batasan prototype berbasis localStorage dan menjadi bahan keputusan saat migrasi ke backend sungguhan. Operasi baru pada Fase 6 mengikuti batasan yang sama dan dicatat di `docs/CHANGELOG.md`.
