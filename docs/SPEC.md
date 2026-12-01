# docs/SPEC.md - Spesifikasi Lengkap ClairWash

Bagian 1 sampai 11 dan Lampiran A sampai C adalah satu file. Baca bagian yang relevan di awal setiap fase. Jika AGENTS.md dan file ini berbeda, file ini yang berlaku untuk data, harga, status, dan seed.

=== 1. PROYEK ===
Nama resmi produk: ClairWash. Gunakan nama ini di kode, UI, dokumentasi, komentar, nama package, dan data. Jika menemukan nama lama LaundryHub atau variasinya di mana pun, ganti menjadi ClairWash tanpa mengubah substansi.
ClairWash adalah functional web prototype marketplace laundry on-demand multi-mitra untuk tugas akhir mata kuliah. Satu website, tiga dashboard, satu ekosistem: Customer (cari laundry, pesan, bayar, lacak), Partner/mitra (terima atau tolak pesanan, ubah status, kelola layanan dan harga, lihat pendapatan), Admin (kelola mitra, pelanggan, pesanan, transaksi, komisi, reset demo). Wilayah simulasi: Palangka Raya. Semua mitra dan data adalah dummy fiktif; jangan memakai nama bisnis nyata dan jangan mengklaim sebagai mitra sungguhan.
Target: prototype yang dapat didemonstrasikan secara langsung, dinamis, saling terhubung, responsif, dapat di-deploy ke Vercel, dengan arsitektur siap dimigrasikan ke backend sungguhan.

=== 2. TEKNOLOGI (TETAP) ===
Next.js App Router (versi stabil terbaru saat project dibuat), TypeScript mode strict, React, Tailwind CSS, Lucide React, Zod, React Hook Form, Vitest, React Context untuk state bersama (session, toast) ditambah hook langganan data. Data bisnis di localStorage, session di sessionStorage. Git dan GitHub, deployment Vercel.
DILARANG pada tahap prototype: PHP, MySQL, PostgreSQL, Supabase, backend atau database eksternal, payment gateway asli, WhatsApp API, Google Maps API, GPS real-time, Zustand/Redux, atau dependency lain yang tidak diperlukan. Jangan memasang dependency baru tanpa alasan tertulis. Pasang versi stabil yang kompatibel, jangan memaksakan versi lama dari tutorial.

=== 3. BAHASA, MATA UANG, FORMAT ===
Seluruh teks antarmuka berbahasa Indonesia (label, tombol, pesan error, toast, empty state, placeholder). Kode, nama variabel, dan komentar berbahasa Inggris. Mata uang Rupiah (IDR): simpan sebagai bilangan bulat, format hanya di UI dengan Intl id-ID (contoh Rp28.000). Waktu disimpan ISO 8601 dan ditampilkan zona Asia/Jakarta. Input berat menerima koma maupun titik desimal (3,4 dan 3.4 sama).

=== 4. ARSITEKTUR (WAJIB DIPATUHI) ===
Lapisan: UI (app, components) -> hooks -> services -> repository interfaces -> local repositories -> StorageAdapter -> localStorage. Aturan:
- Komponen UI tidak boleh membaca atau menulis localStorage/sessionStorage maupun memanggil repository langsung. UI memanggil service lewat hook.
- Logika bisnis tidak boleh berada di JSX. Tidak ada duplikasi perhitungan harga, validasi status, atau pemeriksaan izin di banyak tempat.
- Harga dan komisi hanya di services/pricing.service.ts (fungsi murni). Transisi status hanya di constants/order-status.ts (tabel) dan services/order.service.ts. Auth demo di auth.service.ts. Izin akses di lib/auth/permissions.ts.
- Repository hanya baca, tulis, filter dasar. Implementasi dipilih di repository.factory.ts dan services/container.ts (NEXT_PUBLIC_DATA_SOURCE=local).
- Service mengembalikan Result (sukses membawa data, gagal membawa kode dan pesan Indonesia). Validasi input memakai skema Zod di src/schemas.
- Semua tipe di src/types. Semua halaman yang membaca data adalah Client Component dengan status loading (isReady) agar tidak terjadi hydration mismatch. Jangan memakai middleware untuk auth. Akses storage hanya di sisi client dan terbungkus guard SSR.
- Satu namespace localStorage: ClairWash:users, partners, services, addresses, orders, order-history, payments, notifications, settings, credentials, meta. Session di sessionStorage: ClairWash:session. Jangan membuat key per halaman.
- Setiap tulisan data memancarkan event ClairWash:data-changed; event storage browser menangani antartab; hook useRepositoryQuery berlangganan sehingga dashboard lain ikut diperbarui.
- Seed hanya berjalan jika ClairWash:meta belum ada (jangan menimpa data pengguna saat refresh). Meta menyimpan schemaVersion, seededAt, orderCounter. Koleksi dengan JSON rusak di-reseed dengan peringatan, bukan membuat aplikasi crash.

=== 5. MODEL DATA ===
ID berprefiks (usr_, ptn_, svc_, adr_, ord_, hst_, pay_, ntf_) dari crypto.randomUUID. Email selalu huruf kecil dan unik. Kode pesanan CW-YYYYMMDD-0001 dari orderCounter.
User: id, fullName, email, phone, role (customer|partner|admin), status (active|inactive), createdAt, updatedAt. Kredensial terpisah di ClairWash:credentials (hash SHA-256 via Web Crypto); dilarang menyimpan kata sandi mentah.
Partner: id, ownerId, businessName, description, address, area, serviceAreas[], phone, operatingHours{open,close}, minimumWeight (minimum estimasi berat per pesanan, kg), deliveryFee, pickupDeliveryAvailable, dropoffPickupAvailable, isOpen (sakelar manual buka/tutup), isActive (diatur admin), ratingDummy, imageUrl (path gambar lokal, bukan base64), createdAt, updatedAt.
LaundryService: id, partnerId, name, type (wash_only|wash_and_iron|iron_only), description, pricePerKg, minimumChargeKg, estimatedHours, isActive. Tidak dihapus fisik jika pernah dipakai pesanan (arsipkan/nonaktifkan).
Address: id, customerId, label, recipientName, phone, fullAddress, notes?.
Order: id, orderCode, customerId, partnerId, serviceId; snapshot: customerNameSnapshot, customerPhoneSnapshot, partnerNameSnapshot, serviceNameSnapshot, serviceTypeSnapshot, pricePerKgSnapshot, minimumChargeKgSnapshot, commissionRateSnapshot; estimatedWeightKg, actualWeightKg? (berat aktual hasil timbangan mitra), weightVerifiedAt? (ISO 8601), billableWeightKg; fulfillmentMethod (pickup_delivery|dropoff_pickup); pickupAddress? (salinan), scheduledAt? (wajib untuk pickup_delivery); laundrySubtotal, deliveryFee, totalPrice, commissionAmount, partnerNetAmount; paymentMethod (cash|digital_simulated), paymentStatus (unpaid|paid|failed|refunded); status; notes?, rejectionReason?, cancellationReason?, cancelledBy?, completedAt?, createdAt, updatedAt.
OrderStatus: pending_partner_confirmation, confirmed, awaiting_pickup, picked_up, awaiting_customer_dropoff, received_at_partner, awaiting_customer_approval, washing, drying, ironing, ready, out_for_delivery, awaiting_customer_pickup, completed, rejected, cancelled.
OrderStatusHistory (append-only): id, orderId, previousStatus|null, newStatus, changedBy (userId atau system), note?, createdAt.
OrderAdjustment (append-only, id berprefiks adj_): id, orderId, estimatedWeightKg, actualWeightKg, previousTotalPrice, adjustedTotalPrice, differenceAmount (bulat, rupiah), result (naik|turun|tidak_berubah), decision (diterapkan_otomatis|disetujui|ditolak|menunggu), requiredApproval, recordedBy, decidedBy?, createdAt, decidedAt?. Satu pesanan maksimal satu penyesuaian menunggu; penolakan memakai jalur cancel yang sama.
Payment: id, orderId, kind (initial|top_up|partial_refund), method, amount, status, reference?, paidAt?, refundedAt?, recordedBy?, createdAt. Status pembayaran pesanan adalah agregasi seluruh payment, dengan partial_refund tidak dihitung sebagai tagihan. Kebijakan dan semua angka batas penimbangan hanya di constants/adjustment-policy.ts; penalaran ambang hanya di evaluateAdjustment.
Notification: id, userId, orderId?, message, createdAt, readAt?.
PlatformSettings: commissionRate (persen, awal 10), serviceFee (awal 0, tidak ditambahkan ke total), platformName, supportPhone, operatingArea.

=== 6. ATURAN HARGA (pricing.service.ts) ===
Berat tagihan = maksimum dari minimumChargeKg layanan dan pembulatan ke atas estimasi berat. Subtotal laundry = berat tagihan x harga per kg. Biaya pengiriman = deliveryFee mitra hanya untuk pickup_delivery, selain itu 0. Total = subtotal + biaya pengiriman (komisi tidak ditambahkan ke pelanggan). Komisi = pembulatan terdekat (subtotal x tarif komisi). Pendapatan bersih mitra = subtotal - komisi; biaya pengiriman dilaporkan terpisah. Semua angka dihitung ulang di service saat pesanan dibuat lalu dibekukan sebagai snapshot; perubahan harga atau komisi tidak mengubah pesanan lama. Pendapatan dan statistik hanya menghitung status completed. Contoh baku: Rp7.000/kg, 3,4 kg, minimum 3 kg, pickup+delivery Rp10.000 => 4 kg, subtotal Rp28.000, total Rp38.000, komisi 10% Rp2.800, bersih Rp25.200. Setelah penimbangan, harga dihitung ulang memakai berat aktual dengan snapshot tarif, minimum tagihan, komisi, metode penyerahan, dan ongkir yang sama seperti saat pesanan dibuat; perubahan tarif atau komisi saat ini tidak memengaruhi pesanan lama. Selisih total dirinci sebagai top_up unpaid untuk kenaikan atau partial_refund untuk penurunan, keduanya tercatat sebagai payment baru. Berat aktual 3,9 kg dari estimasi 3,4 kg tetap menghasilkan total Rp38.000 karena berat tagihan masih 4 kg; 4,5 kg menjadi subtotal Rp35.000 dan selisih Rp7.000; 2,2 kg menjadi subtotal Rp21.000 dan selisih -Rp7.000.

=== 7. ATURAN STATUS (satu-satunya sumber kebenaran) ===
Transisi (dari -> ke [aktor] syarat):
- pending_partner_confirmation -> confirmed [partner]; -> rejected [partner] alasan wajib; -> cancelled [customer|admin].
- confirmed -> awaiting_pickup [partner] jika pickup_delivery; -> awaiting_customer_dropoff [partner] jika dropoff_pickup.
- confirmed|awaiting_pickup|awaiting_customer_dropoff -> cancelled [customer (hanya sebelum pakaian diterima)|admin] alasan wajib untuk admin.
- awaiting_pickup -> picked_up [partner]; picked_up|awaiting_customer_dropoff -> received_at_partner [partner].
- received_at_partner -> awaiting_customer_approval [partner] saat penimbangan aktual memerlukan persetujuan; -> washing [partner] untuk wash_only dan wash_and_iron; -> ironing [partner] untuk iron_only. Berat aktual dicatat sekali melalui aksi layanan record_weight; jika penimbangan memerlukan persetujuan, pencucian atau setrikaan baru boleh dimulai setelah pelanggan menyetujui penyesuaian.
- awaiting_customer_approval -> washing (wash_only/wash_and_iron) atau -> ironing (iron_only) [customer] setelah menyetujui penyesuaian; -> cancelled [customer] sebagai penolakan penyesuaian; -> cancelled [admin] dengan alasan. Mitra tidak memiliki aksi transisi pada status ini.
- washing -> drying; drying -> ironing (hanya wash_and_iron) atau -> ready (hanya wash_only); ironing -> ready. Semuanya [partner].
- ready -> out_for_delivery (pickup_delivery) atau -> awaiting_customer_pickup (dropoff_pickup) [partner].
- out_for_delivery -> completed [customer|partner]; awaiting_customer_pickup -> completed [partner]. Untuk pembayaran tunai, aksi ini wajib sekaligus menandai pembayaran diterima.
rejected, cancelled, completed adalah status akhir. Admin hanya boleh membatalkan (dengan alasan), menandai pembayaran, dan menambah catatan; tidak ada buka-kembali pesanan. Setiap perubahan menambah satu baris OrderStatusHistory. Service menolak transisi di luar tabel dengan pesan Indonesia. Pembayaran digital: disimulasikan lewat tombol Simulasikan Pembayaran Berhasil (boleh saat pending). Jika pesanan rejected atau cancelled setelah paid, status pembayaran menjadi refunded (simulasi) dan dicatat. Dilarang ada form yang meminta nomor kartu, PIN, CVV, atau kredensial pembayaran asli.

=== 8. ATURAN BISNIS LAIN ===
Satu pesanan satu mitra satu layanan. Customer hanya melihat pesanannya; mitra hanya pesanan miliknya; admin melihat semua. Mitra dapat dipesan hanya jika isActive dan isOpen, layanan aktif, metode penyerahan tersedia, jadwal tidak di masa lalu dan dalam jam operasional, alamat wajib untuk pickup_delivery, estimasi berat angka positif dan minimal minimumWeight mitra. Mitra nonaktif tidak tampil di katalog dan tidak menerima pesanan baru, tetapi boleh menyelesaikan pesanan yang berjalan. Akun pelanggan nonaktif tidak dapat login. Pesanan, riwayat, dan pembayaran tidak pernah dihapus kecuali oleh Reset Demo. Alamat boleh dihapus fisik karena pesanan menyimpan salinan.
Peran dan akses: Customer = data miliknya; Partner = profil, layanan, pesanan miliknya; Admin = semuanya. RoleGuard di browser hanya simulasi; catat pada dokumentasi bahwa produksi wajib memeriksa di server.

=== 9. DATA DEMO (seed): ringkasan; data tetap ada di Lampiran A ===
Kata sandi demo semua akun: demo1234 (ditampilkan pada halaman login dengan peringatan jangan memakai kata sandi asli). Akun: customer@clairwash.demo, customer2@clairwash.demo, customer3@clairwash.demo, partner-a@clairwash.demo, partner-b@clairwash.demo, partner-c@clairwash.demo, admin@clairwash.demo. 3 mitra fiktif di area Palangka Raya dengan harga, minimum tagihan, biaya antar, dan layanan berbeda (2 sampai 4 layanan per mitra, satu mitra tidak menyediakan Iron Only atau tidak menyediakan pickup). 3 sampai 5 alamat pelanggan. 4 sampai 5 pesanan awal dengan status bervariasi yang konsisten (riwayat status, pembayaran, snapshot, dan komisi harus cocok). Komisi awal 10%. Tersedia Demo Access, Reset Demo Data (khusus admin, dengan konfirmasi), Isi Ulang Data Contoh, label mode prototype, serta Ekspor dan Impor JSON.

=== 10. STANDAR KODE ===
TypeScript strict tanpa any yang tidak perlu. Komponen kecil dan berprops jelas, tidak ada komponen raksasa. Tidak ada kode mati, file tidak terpakai, atau tombol dekoratif: setiap tombol, formulir, dan navigasi harus memiliki fungsi nyata. Setiap interaksi memberi umpan balik (loading, sukses, error spesifik, empty state, konfirmasi untuk aksi merusak). Jangan mengorbankan fungsionalitas demi tampilan. Hindari tampilan template dashboard generik: bersih, modern, palet navy/biru dengan aksen teal, latar putih dan abu sangat muda, sudut membulat sedang, ikon Lucide, tipografi Inter atau Geist. Tata letak responsif dari lebar 360px.

=== 11. CARA KERJA ===
Setiap fase mengikuti: Plan -> Implement -> Test -> Review -> Continue.
1. Mode Plan: baca struktur project dan file terkait, lalu sajikan rencana (file yang dibuat atau diubah, urutan, risiko). Jangan ubah file. Tunggu persetujuan saya.
2. Mode Build: implementasikan hanya cakupan fase yang diminta. Jangan mengerjakan fase berikutnya. Jangan membuat seluruh aplikasi sekaligus.
3. Test: jalankan typecheck, lint, test, dan build pada fase yang relevan; perbaiki sampai bersih.
4. Review: periksa diri sendiri terhadap acceptance criteria, cari bug dan regresi, periksa tidak ada duplikasi logika.
5. Laporkan: file yang dibuat atau diubah, perintah dan hasilnya, acceptance criteria satu per satu (LULUS, GAGAL, atau BELUM DIUJI), masalah yang tersisa, dan keputusan teknis yang Anda ambil. Fitur yang belum diuji tidak boleh dinyatakan selesai. Berhenti dan tunggu persetujuan.
Baca file terkait sebelum mengubahnya. Jangan menghapus kode yang sudah bekerja tanpa alasan teknis tertulis. Jangan mengubah arsitektur utama secara sepihak: jika perlu, jelaskan masalahnya dan minta keputusan. Jangan mengganti data nyata dengan data statis agar UI terlihat penuh. Perbarui README dan docs ketika arsitektur berubah. Prioritas: selesaikan P0 dan alur transaksi utama sebelum P1; jangan memulai P2 sebelum alur utama stabil.
Halaman sementara (ComingSoon) yang dibuat agar link tidak 404 harus diberi komentar TEMPORARY dan dicatat di docs/CHANGELOG.md; semuanya harus sudah diganti sebelum Fase 9 selesai.


LAMPIRAN A - DATA SEED TETAP
Aturan: seed deterministik. Tanggal dihitung relatif terhadap waktu seed (H = hari seed). Kode pesanan CW-<tanggal seed>-0001 sampai 0005, orderCounter awal 5. Kata sandi semua akun: demo1234. Komisi awal 10%. Semua nama fiktif; telepon dummy 0812-0000-00xx.

AKUN
- customer@clairwash.demo: Rani Pratiwi (customer), 0812-0000-0001
- customer2@clairwash.demo: Dimas Saputra (customer), 0812-0000-0002
- customer3@clairwash.demo: Siti Maharani (customer), 0812-0000-0003
- partner-a@clairwash.demo: pemilik Segar Laundry Kampus
- partner-b@clairwash.demo: pemilik Bersih Cepat Express
- partner-c@clairwash.demo: pemilik Kinclong Home Laundry
- admin@clairwash.demo: Admin ClairWash

MITRA (semua isActive true dan isOpen true)
A. Segar Laundry Kampus; area Jekan Raya; jam 07:00-21:00; minimumWeight 2 kg; deliveryFee Rp10.000; pickup_delivery ya; dropoff_pickup ya; rating dummy 4,7.
   - Wash Only: Rp5.000/kg, minimum tagihan 3 kg, 24 jam
   - Wash and Iron: Rp7.000/kg, minimum tagihan 3 kg, 48 jam
   - Iron Only: Rp4.000/kg, minimum tagihan 2 kg, 12 jam
B. Bersih Cepat Express; area Pahandut; jam 06:00-22:00; minimumWeight 1 kg; deliveryFee Rp12.000; pickup_delivery ya; dropoff_pickup ya; rating dummy 4,5.
   - Wash Only: Rp6.000/kg, minimum tagihan 2 kg, 12 jam
   - Wash and Iron: Rp8.500/kg, minimum tagihan 2 kg, 24 jam
   - (tidak ada Iron Only)
C. Kinclong Home Laundry; area Bukit Batu; jam 08:00-20:00; minimumWeight 3 kg; deliveryFee Rp0; pickup_delivery TIDAK tersedia; dropoff_pickup ya; rating dummy 4,3.
   - Wash Only: Rp4.500/kg, minimum tagihan 4 kg, 48 jam
   - Wash and Iron: Rp6.000/kg, minimum tagihan 4 kg, 72 jam
   - Iron Only: Rp3.500/kg, minimum tagihan 3 kg, 24 jam

ALAMAT (4, penerima = nama pemilik, telepon sama, alamat fiktif)
- Rani: Kos (Jl. Contoh Kampus No. 12, Jekan Raya) dan Rumah (Jl. Contoh Pahandut No. 5, Pahandut)
- Dimas: Rumah (Jl. Contoh Pahandut No. 21, Pahandut)
- Siti: Kontrakan (Jl. Contoh Bukit Batu No. 8, Bukit Batu)

PESANAN (5; riwayat status, pembayaran, snapshot, komisi harus persis cocok)
1. 0001: Rani ke A, Wash and Iron, estimasi 3,4 kg, pickup_delivery, digital, dibuat H-5, status completed. Berat tagihan 4; subtotal 28.000; ongkir 10.000; total 38.000; komisi 2.800; bersih mitra 25.200; pembayaran paid.
   Riwayat: pending_partner_confirmation, confirmed, awaiting_pickup, picked_up, received_at_partner, washing, drying, ironing, ready, out_for_delivery, completed.
2. 0002: Dimas ke B, Wash Only, estimasi 2,5 kg, dropoff_pickup, tunai, dibuat H-1, status washing. Berat tagihan 3; subtotal 18.000; ongkir 0; total 18.000; komisi 1.800; bersih 16.200; pembayaran unpaid.
   Riwayat: pending_partner_confirmation, confirmed, awaiting_customer_dropoff, received_at_partner, washing.
3. 0003: Siti ke C, Iron Only, estimasi 3 kg, dropoff_pickup, tunai, dibuat H-2, status awaiting_customer_pickup. Berat tagihan 3; subtotal 10.500; ongkir 0; total 10.500; komisi 1.050; bersih 9.450; pembayaran unpaid.
   Riwayat: pending_partner_confirmation, confirmed, awaiting_customer_dropoff, received_at_partner, ironing, ready, awaiting_customer_pickup.
4. 0004: Rani ke B, Wash and Iron, estimasi 4,2 kg, pickup_delivery (jadwal H+1 pukul 10:00 dalam jam operasional), digital, dibuat H, status pending_partner_confirmation. Berat tagihan 5; subtotal 42.500; ongkir 12.000; total 54.500; komisi 4.250; bersih 38.250; pembayaran paid.
   Riwayat: pending_partner_confirmation.
5. 0005: Dimas ke A, Wash Only, estimasi 5 kg, pickup_delivery, digital, dibuat H-2, status rejected dengan alasan: Kapasitas hari ini penuh. Berat tagihan 5; subtotal 25.000; ongkir 10.000; total 35.000; komisi 2.500 (tidak dihitung sebagai pendapatan); pembayaran refunded.
   Riwayat: pending_partner_confirmation, rejected.
Payment: satu per pesanan sesuai status di atas; pembayaran digital punya reference simulasi. Kelima pesanan awal tidak memiliki berat aktual, waktu verifikasi, maupun penyesuaian berat; seluruh payment awal bertipe initial. schemaVersion awal adalah 2. Data versi 1 yang sudah tersimpan dimigrasikan dengan menambahkan tipe initial pada payment lama dan koleksi penyesuaian kosong tanpa mengubah pesanan, riwayat, atau angka acuan di atas.

ANGKA ACUAN (wajib terpenuhi persis oleh seed; dipakai test dan demo)
- Pelanggan 3; mitra aktif 3, nonaktif 0; total pesanan 5.
- Per status: completed 1, washing 1, awaiting_customer_pickup 1, pending_partner_confirmation 1, rejected 1. Pesanan aktif (bukan status akhir) = 3.
- Total nilai transaksi (hanya completed) Rp38.000; komisi platform Rp2.800.
- Pendapatan bersih laundry: Mitra A Rp25.200 (ongkir Rp10.000 dilaporkan terpisah), Mitra B Rp0, Mitra C Rp0.
- Pembayaran: paid 2 (0001, 0004), unpaid 2 (0002, 0003), refunded 1 (0005).
- Harga mulai per kg di katalog: A Rp4.000, B Rp6.000, C Rp3.500.

SKENARIO PRESENTASI BAKU: login customer@clairwash.demo, pilih Segar Laundry Kampus, Wash and Iron, 3,4 kg, pickup_delivery, bayar digital simulasi => total Rp38.000, komisi Rp2.800, bersih Rp25.200; login partner-a@clairwash.demo, terima dan proses sampai selesai; login admin@clairwash.demo, lihat transaksi dan komisi.


LAMPIRAN B - BRIEF VISUAL
TUJUAN: antarmuka bersih, modern, dan terasa produk nyata, bukan template. Fungsi tetap nomor satu.

TOKEN
- Warna: navy 900 #0B1F3A (judul), biru primer 600 #1F5FBF (tombol utama, link), biru muda 50 #EEF4FD (latar aksen), teal 500 #14B8A6 (aksen), abu 50 #F6F8FB (latar halaman), abu 200 #E2E8F0 (garis), teks isi #334155, kartu putih.
- Status: menunggu kuning #F59E0B; dikonfirmasi dan menunggu penjemputan biru; diproses (washing, drying, ironing) cyan; siap teal; selesai hijau #16A34A; ditolak dan dibatalkan merah #DC2626; refunded abu. Warna selalu disertai teks atau ikon.
- Font Inter atau Geist; judul tebal 600-700; isi 400-500; dasar 16px. Radius kartu 14px, input dan tombol 10px. Bayangan tipis dan garis 1px; hindari gradien berat. Ikon Lucide 20px.
- Ilustrasi: SVG vektor abstrak (gelembung sabun, tetesan air, lipatan pakaian, kurir sederhana) dengan warna palet; tanpa foto stok dan tanpa angka atau data palsu pada ilustrasi. Gambar mitra dari public/images/partners berupa placeholder SVG bergaya sama.
- Gerak: transisi 150-200 ms untuk hover, fokus, buka-tutup; hormati prefers-reduced-motion.

POLA UMUM
- Status pesanan selalu StatusBadge berwarna dengan label Indonesia (contoh: Menunggu Konfirmasi, Dalam Pencucian, Siap Diambil).
- Setiap daftar punya skeleton, empty state yang memberi aksi (ilustrasi kecil dan tombol), dan error state dengan Coba Lagi.
- Formulir: label di atas input, pesan error di bawah field, satu tombol utama per layar, tombol menampilkan loading saat proses.
- Mobile: sidebar menjadi navigasi bawah maksimal 5 item; tabel menjadi kartu; target sentuh minimal 44px; modal menjadi bottom sheet.

HALAMAN
- Landing: navbar menempel; hero dua kolom (kiri headline, subjudul, CTA Pesan Laundry Sekarang dan Lihat Cara Kerja; kanan ilustrasi); Cara Kerja 4 langkah bernomor dengan ikon; Rekomendasi Mitra (ditambah di Fase 5A); Keunggulan 3 sampai 4 kartu; blok ajakan untuk mitra; FAQ akordeon; CTA penutup; footer ringkas.
- Katalog: judul dan kolom pencarian lebar; filter chip horizontal (wilayah, layanan, harga, metode) yang menjadi bottom sheet di mobile; grid 3 kolom desktop, 2 tablet, 1 mobile. PartnerCard: gambar 16:9, badge Buka atau Tutup, nama, area, rating berlabel Contoh, harga mulai, estimasi, ikon metode penyerahan, tombol Lihat Detail.
- Detail mitra: sampul, nama, info ringkas; kolom kiri daftar ServiceCard (nama, jenis, harga per kg, minimum tagihan, estimasi, tombol Pilih); kolom kanan ringkasan mitra yang menempel; di mobile ada bar CTA menempel di bawah.
- Form pesanan: stepper 3 langkah (Layanan dan berat; Penyerahan dan jadwal; Pembayaran dan konfirmasi); PriceSummary menempel di kanan dengan berat tagihan, subtotal, ongkir, total (mobile: ringkasan ciut di atas tombol); error inline spesifik.
- Tracking: header kode pesanan, StatusBadge besar, tombol aksi yang relevan; OrderTimeline vertikal (selesai hijau, saat ini biru berdenyut halus, mendatang abu; tiap langkah punya ikon, waktu, catatan); kartu rincian harga dan pembayaran; kartu info mitra.
- Dashboard customer: sapaan, kartu pesanan aktif terbaru, pintasan Cari Laundry, riwayat ringkas.
- Dashboard mitra: StatCard (pesanan baru, aktif, selesai, total transaksi, estimasi bersih); daftar Pesanan Baru dengan tombol cepat Terima dan Tolak; tab kategori untuk Pesanan Aktif; detail dua kolom (pelanggan dan layanan di kiri, aksi dan timeline di kanan). Layanan: kartu dengan sakelar Aktif dan tombol Ubah. Pendapatan: StatCard bruto, komisi, bersih, ongkir, dan tabel transaksi.
- Dashboard admin: grid 8 StatCard; tabel padat dengan baris filter di atas (pencarian dan pilihan) dan pagination sederhana; detail pesanan halaman penuh dengan timeline dan aksi admin; Pengaturan dalam kartu terpisah; kartu Alat Demo berbingkai kuning dengan peringatan jelas, tombol Reset merah dengan konfirmasi.
- Aksesibilitas: kontras minimal AA, fokus terlihat, urutan tab logis, label ARIA untuk tombol ikon.


LAMPIRAN C - STRUKTUR DIREKTORI TARGET
Struktur adalah target, bukan perintah membuat semua file sekaligus; setiap file dibuat saat fasenya tiba.
ClairWash/
  AGENTS.md
  public/images/{logo.svg, hero/, partners/, placeholders/}
  src/
    app/
      layout.tsx, page.tsx, globals.css, not-found.tsx, loading.tsx
      (public)/laundry/page.tsx, laundry/[partnerId]/page.tsx, how-it-works/, about/
      (auth)/login/, register/
      customer/{layout, dashboard, checkout, orders/[orderId], addresses, profile}
      partner/{layout, dashboard, orders/[orderId], services, profile, earnings}
      admin/{layout, dashboard, partners, customers, orders, payments, settings}
    components/{ui, layout, shared, customer, partner, admin}
    providers/ (app-provider, session-provider, toast-provider)
    services/{auth, order, pricing, partner, payment, admin, notification}.service.ts + container.ts
    repositories/
      interfaces/{user, partner, service, order, payment, address, order-history, notification, settings}.repository.ts
      local/local-*.repository.ts
      repository.factory.ts
    lib/
      storage/{storage.adapter, local-storage.adapter, memory-storage.adapter, storage-keys, storage-events, storage-migration}.ts
      auth/{role-guard.tsx, demo-accounts.ts, permissions.ts}
      utils/{currency, date, id, validation, number-input}.ts
      constants/{order-status, roles, config}.ts
      result.ts, errors.ts, data-integrity.ts
    hooks/ (use-repository-query, use-session, use-toast, ...)
    schemas/ (zod: auth, order, service, partner, settings)
    types/
    data/ (seed, mock-users, mock-partners, mock-services, mock-orders)
  docs/{SPEC.md, PROJECT.md, DATA-MODEL.md, DEMO-GUIDE.md, CHANGELOG.md, TEST-REPORT.md}
  .env.example, .gitignore, package.json, tsconfig.json, next.config.ts, vitest.config.ts
File uji diletakkan berdampingan dengan modul yang diuji (nama.test.ts).
