# CHANGELOG

## Fase 1 - Persiapan dan inisialisasi project (2026-11-29)

### Perubahan

- Inisialisasi Next.js 16.4.6 (App Router, `src/`, TypeScript strict, Tailwind CSS, ESLint, alias `@/*`) tanpa menimpa `AGENTS.md` dan `docs/SPEC.md`.
- Pemasangan dependency runtime: `lucide-react`, `zod`, `react-hook-form`, `@hookform/resolvers`; dev dependency: `vitest`.
- Skrip `package.json`: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`).
- Kerangka direktori awal: `src/app`, `src/lib/constants`; direktori lain dibuat saat fasenya tiba.
- Beranda sementara berbahasa Indonesia yang menampilkan nama ClairWash, metadata dengan `lang="id"`.
- File konfigurasi: `.env.example`, `.gitignore`, `vitest.config.ts`, `README.md`, `next.config.ts`, `eslint.config.mjs`.
- Smoke test Vitest berdampingan dengan modul: `src/lib/constants/config.test.ts`.
- Commit awal repository git.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run dev` | HTTP 200 di `/`, konten mengandung "ClairWash", `Content-Type: text/html` |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 1 file test, 1 test lulus (Vitest 5.1.2) |
| `npm run build` | Berhasil; rute statis `/` dan `/_not-found` |
| Hash `docs/SPEC.md` | `AB6D1DEE...CD952`, sama seperti sebelum inisialisasi |

Versi terpasang: Node.js v22.15.0, npm 10.9.2, Next.js 16.4.6, React 19.3.0, Tailwind CSS 4.3.3, TypeScript 5.x, Vitest 5.1.2, ESLint 9.x.

Perintah lint yang benar-benar dijalankan: `npm run lint` → `eslint src next.config.ts vitest.config.ts eslint.config.mjs`. Perintah `next lint` sudah dihapus pada Next.js 16, sehingga ESLint CLI dipakai langsung sesuai dokumentasi bawaan `node_modules/next/dist/docs/`.

Bukti dokumen dibaca: dari `AGENTS.md` — arsitektur wajib UI → hooks → services → repositories → StorageAdapter → localStorage, dan pekerjaan baru dimulai di mode Plan lalu menunggu persetujuan. Dari Lampiran A `docs/SPEC.md` — total nilai transaksi pesanan completed Rp38.000 dengan komisi platform Rp2.800.

### Keputusan teknis

1. `@types/node` dinaikkan dari `^20` (bawaan scaffold) menjadi `^22` karena Vitest 5 mensyaratkan `^22 || >=24`; pemasangan dilakukan tanpa `--force` atau `--legacy-peer-deps`.
2. `package.json` menggunakan `"type": "module"` agar `vitest.config.ts` dimuat sebagai ESM dan tidak memunculkan peringatan loader Vite.
3. `turbopack.root` ditetapkan ke `process.cwd()` untuk menghilangkan peringatan lockfile ganda di folder induk. Pendekatan memakai `import.meta.url` pernah membuat artefak build bersarang, sehingga dibatalkan dan artefaknya dihapus.
4. Skrip lint memakai pola eksplisit agar ESLint tidak memeriksa hasil build `.next`; `**/.next/**` juga ditambahkan ke `globalIgnores`.
5. `next dev` menambahkan blok `<!-- BEGIN:nextjs-agent-rules -->` ke `AGENTS.md` secara otomatis. Blok tersebut dipertahankan dan di-commit sesuai petunjuk di dalamnya; isi aturan ClairWash di atas blok tidak diubah.
6. Git tidak tersedia di PATH, sehingga perintah git dijalankan lewat `C:\Program Files\Git\cmd\git.exe`. Identitas commit diatur lokal ke `ClairWash Prototype <prototype@clairwash.local>` karena tidak ada konfigurasi global.
7. Belum ada halaman `ComingSoon` atau penanda `TEMPORARY` pada Fase 1.

### Masalah tersisa

- Belum ada UI fitur, data, storage, autentikasi, atau logika bisnis; seluruhnya merupakan cakupan fase berikutnya.
- Pengujian di browser pada tiga lebar layar menjadi cakupan Fase 2 dan Fase 9C.

## Fase 2 - Design system dan landing page (2026-11-29)

### Perubahan

- Token visual Lampiran B ditulis di `src/app/globals.css` memakai `@theme` Tailwind 4: navy, biru primer, biru muda, teal, abu, garis, teks isi, radius kartu 14px, radius kontrol 10px, delapan pasang warna status, serta `prefers-reduced-motion`.
- Aset vektor lokal: `public/images/logo.svg` dan `public/images/illustrations/hero-laundry.svg` (tanpa foto stok dan tanpa angka palsu).
- Konstanta konten: `src/lib/constants/navigation.ts` dan `src/lib/constants/landing-content.ts`. Komponen menerima konten lewat props, bukan menyimpan data bisnis di JSX.
- Komponen UI: `button.tsx`, `card.tsx`, `status-badge.tsx`, `faq-accordion.tsx`, `toast.tsx`.
- Infrastruktur toast: `src/providers/toast-provider.tsx` dan `src/hooks/use-toast.ts` (React Context).
- Komponen layout: `navbar.tsx` (sticky, menu mobile berfungsi), `footer.tsx`, `prototype-banner.tsx` (tombol tutup memberi toast), `public-shell.tsx`.
- Komponen bersama: `src/components/shared/coming-soon.tsx` dengan penanda `TEMPORARY`.
- Halaman: `/` (hero, Cara Kerja 4 langkah, Keunggulan, ajakan mitra, FAQ, CTA penutup), `/how-it-works`, `/about`.
- Halaman sementara `TEMPORARY`: `/laundry` (katalog, Fase 5A), `/login` dan `/register` (Fase 3). Ketiganya wajib diganti sebelum Fase 9 selesai.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 1 file test, 1 test lulus |
| `npm run build` | Berhasil; 7 rute statis: `/`, `/_not-found`, `/about`, `/how-it-works`, `/laundry`, `/login`, `/register` |
| `npm run dev` | HTTP 200 untuk keenam rute publik |

### Keputusan teknis

1. Halaman publik dikelompokkan dalam route group `(public)` dan `(auth)` memakai `PublicShell` bersama, tanpa mengubah URL. Root layout hanya memegang `ToastProvider` dan `PrototypeBanner`, supaya dashboard di fase berikutnya tidak otomatis mendapat navbar/footer publik.
2. Sesuai aturan tanpa file atau kode tidak terpakai, primitive yang belum memiliki konsumen (Modal, ConfirmationDialog, form controls, EmptyState, LoadingSkeleton, ErrorState, StatCard, DashboardShell) tidak dibuat pada Fase 2; masing-masing akan dibuat pada fase yang memakainya. `Button` dipakai nyata lewat kontrol "Buka/Tutup semua" pada FAQ.
3. Konstanta navigasi dashboard customer/partner/admin belum dimasukkan agar tidak ada export yang belum dipakai; akan ditambah bersama halaman dashboard terkait.
4. `src/app/page.tsx` dipindah ke `src/app/(public)/page.tsx`. Cache `.next` harus dihapus setelah pemindahan karena `tsc --noEmit` sempat membaca `validator.ts` lama yang merujuk berkas lama.
5. Bagian berlatar gelap tidak memakai override kelas `Card` agar tidak bergantung pada urutan generasi CSS Tailwind saat menimpa `bg-white` dan `p-5`.
6. Belum ada uji tampilan automatis pada 360/768/1280 px; verifikasi visual manual tetap menjadi cakupan Fase 9C.

### Masalah tersisa

- Tiga halaman `TEMPORARY` masih menunggu implementasi aslinya.
- Belum ada storage, service, autentikasi, data seed, atau logika bisnis; seluruhnya cakupan Fase 3 ke atas.
- Navigasi dashboard, tabel, timeline, dan komponen formulir belum tersedia sampai fase yang membutuhkannya.

## Fase 3 - Model data, storage, repository, service inti, dan seed (2026-11-29)

### Perubahan

- Entitas terpusat di `src/types/entities.ts` dan schema Zod di `src/schemas/entities.ts` untuk users, credentials, partners, services, addresses, orders, order history, payments, notifications, settings, dan meta.
- Kontrak `Result`/`AppError` di `src/lib/result.ts` dan `src/lib/errors.ts`; seluruh service mengembalikan `Result` dengan pesan Bahasa Indonesia.
- Utilitas: `currency`, `date` (ISO UTC + Asia/Jakarta), `id` (prefiks `crypto.randomUUID`), `number-input` (koma atau titik), `validation`, dan `auth/password` (SHA-256 Web Crypto untuk seed demo).
- Lapisan storage: `storage.adapter`, `local-storage.adapter` (guard SSR, JSON rusak, kuota penuh), `memory-storage.adapter`, `storage-keys`, `storage-events` (`data-changed` + `storage` antartab), dan `storage-migration` (`schemaVersion = 1`).
- Repository generik `CrudRepository<T>` dengan validasi Zod dan alias per koleksi; `repository.factory.ts` dan `services/container.ts` merakit adapter tanpa duplikasi implementasi.
- `src/data/seed.ts`: seed Lampiran A yang konsisten, idempoten, dapat di-reset (`resetDemoData`/`reseedDemoData`), serta `validateDataIntegrity` untuk relasi, snapshot, riwayat status, total, komisi, dan pembayaran.
- `src/services/pricing.service.ts` sebagai satu-satunya sumber perhitungan harga/komisi; `src/lib/constants/order-status.ts` sebagai satu-satunya tabel status, label, tone, dan transisi; `src/services/order.service.ts` hanya untuk transisi status murni.
- `src/providers/app-provider.tsx` menginisialisasi seed di client dengan `isReady`, `error`, dan `retry`; `src/hooks/use-repository-query.ts` berlangganan event perubahan data.
- `vitest.config.ts` mendapat alias `@/` tanpa dependency baru; `StatusBadge` kini mengimpor `StatusTone` dari konstanta status, bukan mendefinisikan ulang.
- Aset vektor lokal `public/images/partners/partner-{a,b,c}.svg` dipakai seed sebagai gambar mitra.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 11 file test, 36 test lulus (Vitest 5.1.2) |
| `npm run build` | Berhasil; 7 rute statis seperti Fase 2 |

Angka acuan seed terverifikasi: 3 pelanggan, 3 mitra aktif, 5 pesanan dengan satu per status `completed`, `washing`, `awaiting_customer_pickup`, `pending_partner_confirmation`, dan `rejected`; pembayaran 2 `paid`, 2 `unpaid`, 1 `refunded`; harga mulai A/B/C `Rp4.000`/`Rp6.000`/`Rp3.500`; pesanan completed 3,4 kg → 4 kg, subtotal `Rp28.000`, ongkir `Rp10.000`, total `Rp38.000`, komisi `Rp2.800`, bersih mitra `Rp25.200`.

Kasus uji yang dijalankan mencakup contoh baku harga, minimum berat, drop-off tanpa ongkir, perubahan komisi pada pesanan baru, seluruh kombinasi transisi untuk 3 jenis layanan × 2 metode penyerahan × 4 aktor, penolakan transisi invalid dan status akhir, parse angka berkoma, format Rupiah, jadwal H+1 10:00 WIB, validasi entitas Zod, CRUD + event repository, JSON rusak memicu reseed, kuota penuh, guard SSR, seed idempoten, reset data, dan integritas data yang sengaja dirusak.

### Keputusan teknis

1. Satu implementasi generik `CrudRepository<T>` dipakai untuk seluruh koleksi; alias per koleksi menjaga kontrak eksplisit tanpa sebelas file yang hampir identik.
2. Schema Zod Fase 3 hanya untuk entitas. Schema formulir auth/order ditunda sampai fase yang memakainya agar tidak ada file mati.
3. Seed asinkron karena `hashPassword` memakai Web Crypto; `AppProvider` memanggilnya dari `useEffect`, dan test memakai adapter memory sehingga tidak menyentuh browser storage.
4. `formatRupiah` memakai `Intl.NumberFormat("id-ID")` untuk angka lalu menambahkan awalan `Rp` tanpa spasi, agar sesuai contoh baku `Rp38.000` pada spesifikasi.
5. Export tanpa konsumen (`publishDataChanged`, `SESSION_KEY`, `hasText`, `formatTime`, singleton memory adapter, dan `STATUS_TONES`) sengaja tidak dipertahankan; akan ditambahkan kembali pada fase yang memakainya.
6. `reseedDemoData` dipertahankan sebagai alias `resetDemoData` karena spesifikasi Fase 3 meminta kedua nama untuk pemakaian admin di fase berikutnya.
7. Tidak ada dependency baru. Tiga halaman `TEMPORARY` belum diubah karena di luar cakupan Fase 3.

### Masalah tersisa

- Autentikasi, session per tab, RoleGuard, dan dashboard belum dibuat (Fase 4).
- Halaman fitur, pembuatan pesanan lengkap, dan katalog laundry masih sementara/belum ada (Fase 5 ke atas).
- Uji interaksi browser untuk event antartab dan `isReady` belum dilakukan; cakupan verifikasi Fase 9C.

## Fase 4 - Autentikasi demo, session per tab, dan dashboard tiga peran (2026-11-29)

### Perubahan

- `src/types/entities.ts` menambah entitas `Session` (`userId`, `role`). `SESSION_KEY` (`ClairWash:session`) ditambahkan kembali ke `storage-keys.ts`.
- `web-storage.adapter.ts` menjadi satu implementasi Web Storage dengan guard SSR, JSON rusak, dan kuota penuh; `local-storage.adapter.ts` dipakai data bisnis, `session-storage.adapter.ts` dipakai session per tab.
- `src/lib/auth/demo-accounts.ts` menjadi sumber tunggal tujuh akun demo (3 pelanggan, 3 mitra, 1 admin) untuk seed dan panel Akses Demo; `src/data/seed.ts` tidak lagi mengulang data akun secara manual.
- `src/schemas/auth.ts` berisi schema Zod login dan registrasi pelanggan; `src/lib/auth/permissions.ts` berisi `requireCustomer`, `requirePartner`, `requireAdmin`, `canAccessRole`, dan `canAccessOrder`.
- `src/services/auth.service.ts` menyediakan `login`, `logout`, `registerCustomer`, dan `getCurrentUser` dengan `Result`; kata sandi diverifikasi sebagai hash SHA-256, session hanya menyimpan `userId` dan `role`, registrasi customer menyimpan user + credentials di repository.
- `src/providers/session-provider.tsx`, `src/hooks/use-session.ts`, dan `src/hooks/use-app.ts` menginisialisasi session setelah seed siap (`isReady`) serta menyediakan `signIn`, `signOut`, dan `signUp`; provider dipasang di root layout di dalam `AppProvider`.
- `src/lib/auth/role-guard.tsx` membatasi halaman per peran, mengarahkan pengguna tanpa session ke `/login?next=...`, dan pengguna dengan peran salah ke dashboard mereka disertai toast penolakan.
- `/login` dan `/register` tidak lagi `TEMPORARY`: formulir React Hook Form + Zod, toast, validasi inline, tombol Akses Demo langsung, dan redirect aman ke `?next=` atau dashboard peran.
- Navbar publik menampilkan nama pengguna, tautan Dashboard, dan tombol Keluar bila session ada; menu mobile mengikuti status yang sama.
- `DashboardShell`, `dashboard-navigation.ts`, `roles.ts`, `text-input.tsx`, dan `dashboard-overview.tsx` membentuk kerangka dashboard responsif: sidebar desktop, bottom nav maksimal lima item plus "Lainnya", dan logout fungsional.
- Layout beserta halaman `/dashboard` tersedia untuk `/customer`, `/partner`, dan `/admin`, dengan halaman akar `/customer`, `/partner`, `/admin` yang mengalihkan ke dashboard masing-masing. Sebelas menu dashboard lain masih `TEMPORARY` memakai `ComingSoon` dengan tombol kembali ke dashboard masing-masing; `/laundry` tetap `TEMPORARY`.
- `ComingSoon` menerima `backHref` dan `backLabel` supaya tombol kembali relevan di dalam dashboard.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 13 file test, 48 test lulus (Vitest 5.1.2) |
| `npm run build` | Berhasil; 25 rute statis termasuk 3 dashboard dan halaman auth |
| `npm run dev` | HTTP 200 untuk 18 rute yang di-smoke; tidak ada error validasi instant navigation |
| Uji browser Edge headless lewat CDP (tanpa dependency baru) | 9 skenario interaksi lulus, 0 error konsol |

Skenario browser yang diuji: login cepat customer, refresh mempertahankan session, customer ditolak di `/partner` dan `/admin`, kata sandi salah menampilkan toast, registrasi customer + login ulang, logout tanpa menghapus pesanan, dua tab dengan peran berbeda berjalan bersamaan, dan mitra ditolak di `/admin`. Uji pertama menemukan klik terjadi sebelum hidrasi React serta halaman akar `/partner` dan `/admin` belum ada; keduanya diperbaiki dengan menunggu fiber React pada skrip uji dan menambahkan halaman redirect akar.

Test auth mencakup: tujuh akun demo login ke peran benar, kata sandi salah ditolak, email huruf besar diterima, akun nonaktif ditolak dengan pesan jelas, registrasi customer tersimpan dan dapat login ulang, email duplikat ditolak, logout menghapus session tanpa menghapus pesanan, `getCurrentUser` membaca session dari adapter, kata sandi tersimpan sebagai hash 64 karakter heksadesimal. Test permissions mencakup penerimaan/penolakan tiap peran dan batas akses pesanan customer, mitra, dan admin.

### Keputusan teknis

1. `Session` memakai antarmuka `StorageAdapter` yang sama dengan data bisnis, sehingga `createAuthService(container, sessionAdapter)` dapat diuji dengan adapter memory tanpa browser. Singleton default memakai `sessionStorageAdapter`.
2. `RoleGuard` sengaja menahan segmen sampai session client-side selesai. Next.js 16 memberi insight instant navigation untuk segmen tersebut, sehingga `instant = false` dipasang pada layout dan halaman terjangkunguard. Karena `instant` dilarang pada Client Component, konten dashboard diekstrak ke komponen client di bawah halaman server.
3. Daftar akun demo punya satu sumber kebenaran untuk seed dan tombol login cepat, mencegah perbedaan email atau nama antarpermukaan.
4. Guard ini adalah simulasi browser untuk prototype; produksi wajib memeriksa izin dan kredensial di server. Hal ini dicatat di dokumentasi dan tidak dijadikan pengaman nyata.
5. Tidak ada dependency baru. Kata sandi tidak pernah disimpan mentah, dan session sengaja memakai `sessionStorage` agar dua tab dapat memakai peran berbeda tanpa sinkronisasi antartab.
6. `canAccessOrder` disiapkan sebagai fungsi izin murni dan diuji di Fase 4; pemakaiannya pada halaman detail/daftar pesanan menjadi cakupan Fase 5.
7. Halaman akar `/customer`, `/partner`, dan `/admin` melakukan redirect server ke dashboard masing-masing agar kriteria penolakan pada `/partner` dan `/admin` benar-benar melewati `RoleGuard`, bukan menemui 404.

### Masalah tersisa

- Uji tampilan responsif 360/768/1280 px belum otomatis; cakupan Fase 9C. Skrip CDP memakai viewport 1280 px untuk menguji tombol navbar desktop.
- Sebelas menu dashboard tetap `TEMPORARY` dan wajib diganti sebelum Fase 9 selesai; `/laundry` sudah diganti pada Fase 5A.

## Fase 5A - Katalog dan detail mitra (2026-11-29)

### Perubahan

- `src/services/partner.service.ts` menjadi satu-satunya pembaca katalog: daftar mitra aktif beserta layanan aktif, harga mulai, estimasi terlama, metode penyerahan, pencarian, filter wilayah/jenis layanan/band harga/metode, detail mitra, daftar wilayah, dan rekomendasi. Seluruh pembacaan lewat repository dan validasi Zod; kegagalan repository diteruskan sebagai `Result`.
- `src/schemas/catalog.ts` dan `src/lib/constants/catalog.ts` memuat skema filter serta label tampilan; tidak ada data mitra statis di komponen.
- `src/hooks/use-partners.ts` membungkus service dengan `useApp().isReady`, `useRepositoryQuery`, skeleton, error, dan retry untuk katalog, filter options, detail, dan rekomendasi.
- `/laundry` tidak lagi `TEMPORARY`: `PartnerCard`, `PartnerFilterBar` (select responsif + bottom sheet di mobile), pencarian, filter, empty state, dan error state dengan tombol Coba Lagi.
- `/laundry/[partnerId]` menampilkan info usaha, deskripsi, alamat, jam operasional, minimum berat, biaya antar, badge metode, `ServiceCard` per layanan aktif, dan penjelasan saat mitra tutup. Id tidak ditemukan atau mitra nonaktif menampilkan halaman "Mitra tidak ditemukan".
- Bagian Rekomendasi Mitra dipasang di landing page dan memakai service yang sama dengan katalog.
- Tombol "Pilih Layanan" mengarah ke `/customer/checkout?partner=...&service=...` yang masih `TEMPORARY` sampai Fase 5B; penanda ada di kode dan dicatat di bawah.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 14 file test, 61 test lulus (13 test baru untuk partner service) |
| `npm run build` | Berhasil; 30 rute, termasuk `/laundry/[partnerId]` sebagai Partial Prerender |
| Uji browser Edge headless lewat CDP | 12 skenario lulus, 0 error konsol |

Skenario browser yang diuji: harga mulai A/B/C, pencarian, empat filter, empty state + reset, detail A (tiga layanan), detail B (tanpa Iron Only), id tidak ditemukan, mitra tutup dengan tombol nonaktif, tombol Pilih Layanan ke checkout sementara, Rekomendasi Mitra di landing, bottom sheet 360 px, dan tanpa overflow horizontal pada 360/768/1280 px.

### Keputusan teknis

1. `partner.service.ts` memfilter mitra aktif dengan minimal satu layanan aktif; mitra tanpa layanan aktif tidak dapat dipesan sehingga tidak ditampilkan di katalog.
2. Halaman detail memakai Server Component yang menerima `params: Promise<...>` lalu meneruskan `partnerId` ke Client Component, sesuai panduan Next.js 16. `instant = false` dipakai karena data dibaca dari browser setelah seed siap.
3. Filter disimpan di state halaman, bukan URL; deep-link filter tidak menjadi cakupan 5A.
4. Tidak ada dependency baru. Rating ditandai eksplisit "Contoh" pada kartu, detail, dan rekomendasi.
5. `PartnerCard` menerima `priority` untuk kartu pertama guna mengatasi petunjuk LCP Next.js; kartu lain tetap lazy-loaded.

### Masalah tersisa

- `/customer/checkout` masih `TEMPORARY` dan akan diganti pada Fase 5B.
- Sebelas menu dashboard lain masih menunggu fase masing-masing.
- Next.js dev sesekali mencetak petunjuk LCP untuk kartu mitra yang bukan kartu pertama setelah filter diterapkan; ini adalah saran performa, bukan error konsol dan tidak memengaruhi fungsi.

## Fase 5B - Pesanan dan checkout (2026-11-29)

### Perubahan

- Test ditulis lebih dulu (merah) untuk `createOrder`, pembayaran, alamat, pengaturan, schema order, dan parser tanggal; baru kemudian implementasi hingga hijau.
- `src/schemas/order.ts` memuat schema formulir checkout dan input `createOrder`. Angka harga yang dikirim klien dibuang oleh schema, dan validasi alamat/jadwal dipusatkan di sini.
- `src/services/order.service.ts` menyediakan `createOrder`, `createOrderService`, dan `getOrderForCustomer`. Service melakukan validasi mitra aktif/buka, layanan aktif dan kepemilikan, metode penyerahan, berat minimal, alamat kepemilikan, jadwal masa lalu dan jam operasional (`open` termasuk, `close` tidak termasuk), menghitung ulang seluruh angka lewat `pricing.service`, menyimpan snapshot lengkap, membuat kode pesanan dari `orderCounter`, `Payment` awal, `OrderStatusHistory` pertama `null → pending_partner_confirmation`, dan `Notification` untuk pemilik mitra. `validateDataIntegrity` dijalankan pada data gabungan sebelum write; repository memancarkan event `data-changed`.
- `src/services/payment.service.ts` mencatat payment awal `unpaid` untuk tunai dan digital serta menyediakan simulasi digital tanpa form kartu/PIN/CVV. Simulasi menyimpan status `paid`, `reference`, `paidAt`, dan `recordedBy`, lalu memperbarui `paymentStatus` pesanan.
- `src/services/address.service.ts` dan `src/services/settings.service.ts` menyediakan daftar alamat milik pelanggan dan tarif komisi platform untuk checkout.
- `src/hooks/use-checkout.ts` membungkus seluruh service di atas dengan `useApp().isReady`, `useRepositoryQuery`, skeleton, error, dan retry; UI tidak menyentuh storage atau repository.
- `/customer/checkout` tidak lagi `TEMPORARY`: stepper tiga langkah (layanan dan berat, penyerahan/alamat/jadwal/catatan, pembayaran dan konfirmasi) memakai React Hook Form + Zod. Berat menerima koma atau titik, alamat tersimpan dibaca dari repository atau dapat ditulis baru, jadwal memakai `datetime-local` yang diubah ke ISO Asia/Jakarta, dan error inline spesifik ditampilkan per field.
- `PriceSummary` memakai `pricing.service` secara langsung dan menampilkan berat tagihan, subtotal, ongkir, dan total; versi ringkas muncul di atas tombol pada mobile.
- `/customer/checkout/confirmation` menampilkan kode pesanan, status, rincian harga, komisi/bersih mitra, tombol simulasi pembayaran digital, dan tombol Lihat Pesanan. Simulasi serta refresh mempertahankan data dari localStorage.
- Tombol "Pilih Layanan" dan "Pesan Sekarang" di detail mitra kini membuka checkout nyata dengan parameter `partner` dan `service`.
- Primitive `src/components/ui/textarea.tsx` ditambahkan dan dipakai form checkout. `STATUS_TONES` ditambahkan ke konstanta status agar badge memakai satu sumber tone.
- `/customer/orders/[orderId]` sengaja dibuat sebagai halaman sementara berpenanda `TEMPORARY`, akan diganti pada Fase 5C.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 18 file test, 98 test lulus (37 test baru/diperluas untuk Fase 5B) |
| `npm run build` | Berhasil; 32 rute, termasuk `/customer/checkout/confirmation` dan `/customer/orders/[orderId]` sebagai Partial Prerender |
| Uji browser Edge headless lewat CDP | 12 skenario lulus, 0 error konsol |

Skenario browser yang diuji: login customer, checkout dari detail mitra, berat `3,4` menghasilkan `Rp28.000 + Rp10.000 = Rp38.000` dengan berat tagihan 4 kg, error inline berat bukan angka, alamat tersimpan dan jadwal H+1 10:00, pembuatan pesanan dengan komisi `Rp2.800` dan bersih `Rp25.200`, isi localStorage (order, payment, history, notification, `orderCounter = 6`), simulasi pembayaran digital hingga `paid` dan `SIM-0006`, ketahanan setelah refresh, tombol Lihat Pesanan ke halaman sementara, drop-off tanpa ongkir, mitra C tanpa antar-jemput, empty state, serta tanpa overflow horizontal pada 360/768/1280 px.

### Keputusan teknis

1. Input `createOrder` tidak menerima angka harga; schema Zod membuang properti tambahan dan service menjadi satu-satunya tempat perhitungan grosir Pesanan. Harga hanya dihitung di `pricing.service.ts`, status hanya di `order-status.ts` dan `order.service.ts`.
2. Waktu `datetime-local` dianggap sebagai jam Asia/Jakarta, dikonversi ke ISO UTC oleh `parseJakartaDateTimeInput`; validasi jam operasional memakai jam Jakarta dengan batas `open` termasuk dan `close` tidak termasuk.
3. Payment awal tetap `unpaid` untuk dua metode. Simulasi digital hanya mengubah data pembayaran dan `paymentStatus`, tidak mengubah status pesanan, karena konfirmasi mitra masih menjadi langkah berikutnya.
4. `createOrder` menerima container opsional agar test memakai adapter memory; produksi memakai container default localStorage. Event perubahan data dipancarkan otomatis oleh repository, sehingga hook checkout langsung memperbarui tampilan.
5. Halaman checkout dan konfirmasi memakai `instant = false` dan komponen client di bawah Suspense karena `useSearchParams` serta session dibaca di browser, sesuai panduan Next.js 16. Halaman detail pesanan sementara juga memakai `instant = false` dan `await params`.
6. Tidak ada dependency baru. Komponen tidak menyimpan data bisnis statis; seluruh daftar berasal dari repository lewat hook dan service.
7. `validateDataIntegrity` saat ini membandingkan snapshot historis dengan tarif layanan aktif; aturan ini perlu disesuaikan sebelum harga layanan diubah di masa depan. Untuk 5B, test memastikan snapshot tidak berubah walau harga dan komisi diubah setelah pesanan dibuat.

### Masalah tersisa

- `/customer/orders/[orderId]` masih `TEMPORARY` dan wajib diganti pada Fase 5C (selesai diganti pada Fase 5C, lihat bagian berikutnya).
- Daftar dan aksi pesanan customer, konfirmasi/penolakan mitra, serta pengelolaan layanan dan pengaturan admin masih menunggu fase masing-masing.
- `createOrder` melakukan beberapa write repository tanpa transaksi; bila salah satu write gagal, write sebelumnya tidak digulung. Ini menjadi bahan keputusan saat migrasi ke backend nyata.

## Fase 5C - Tracking, riwayat, dan aksi customer (2026-11-29)

### Perubahan

- Test ditulis lebih dulu (merah) untuk tabel aksi, `transitionOrder`, query daftar/detail customer, builder pembayaran refund/tunai, skema transisi, dan helper daftar; baru kemudian implementasi hingga hijau.
- `src/lib/constants/order-status.ts` tetap menjadi sumber tunggal transisi. `ORDER_ACTIONS` dan `actionRequiresNote` diturunkan dari tabel yang sama; aksi `confirm_received` dipakai customer dari `out_for_delivery`, sedangkan `complete` dipakai partner dari `awaiting_customer_pickup`.
- `src/schemas/order.ts` menambah `transitionOrderInputSchema`: membuang angka harga dari klien, membatasi alasan 300 karakter, dan menerima hanya aktor pengguna (`customer`, `partner`, `admin`).
- `src/services/order.service.ts` menambah `getAllowedActions`, `listOrdersForCustomer`, `getOrderDetailForCustomer`, dan `transitionOrder`. Transisi memeriksa peran + `canAccessOrder`, memanggil `applyOrderTransition`, menulis satu baris `OrderStatusHistory` dan notifikasi untuk customer serta pemilik mitra, mengubah pembayaran digital `paid` menjadi `refunded` saat dibatalkan/ditolak, menandai tunai `paid` saat `completed`, menjalankan `validateDataIntegrity`, lalu menulis seluruh perubahan lewat repository.
- Aturan alasan disesuaikan dengan SPEC: penolakan wajib alasan, pembatalan wajib alasan hanya untuk admin; customer boleh membatalkan tanpa alasan sebelum pakaian diterima mitra.
- `src/services/payment.service.ts` menambah builder murni `buildRefundedPayment` dan `buildCashPayment`; tidak ada form kartu, PIN, CVV, atau kredensial pembayaran asli.
- `src/lib/utils/order-list.ts` mengelompokkan tab Aktif/Selesai/Dibatalkan atau Ditolak, filter status, dan pencarian kode pesanan; `src/lib/constants/catalog.ts` menambah `PAYMENT_STATUS_LABELS`.
- `useServiceQuery` diekstrak ke `src/hooks/use-service-query.ts` agar checkout dan pesanan customer memakai satu pola `isReady`, error, dan retry. `src/hooks/use-customer-orders.ts` membungkus daftar, detail, dan mutasi transisi; UI tidak menyentuh storage atau repository.
- Primitive `src/components/ui/confirm-dialog.tsx` menyediakan modal di desktop dan bottom sheet di mobile, alasan opsional/wajib, Escape, klik luar, dan keadaan memproses.
- `/customer/orders` tidak lagi `TEMPORARY`: tab dengan jumlah, filter status, pencarian kode, `OrderCard`, skeleton, error + Coba Lagi, empty state, dan reset filter.
- `/customer/orders/[orderId]` tidak lagi `TEMPORARY`: `OrderTimeline` dari `OrderStatusHistory` nyata, status terkini, alasan tolak/batal, rincian harga dan pembayaran, info mitra, serta aksi yang hanya berasal dari `getAllowedActions`. Pesanan orang lain atau id tidak ada menampilkan "Pesanan tidak ditemukan".
- `/customer/dashboard` memakai `CustomerDashboard`: sapaan, pesanan aktif terbaru, pintasan Cari Laundry/Pesanan Saya, dan riwayat ringkas. `DashboardOverview` bersama tidak diubah untuk partner/admin.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 19 file test, 119 test lulus (21 test baru/diperluas untuk Fase 5C) |
| `npm run build` | Berhasil; 32 rute, termasuk `/customer/orders/[orderId]` sebagai Partial Prerender |
| Uji browser Edge headless lewat CDP | 9 skenario lulus, 0 error konsol |

Skenario browser yang diuji: login dan dashboard dengan pesanan aktif 0004, jumlah tiga tab untuk Rani, tab/filter/pencarian/reset, timeline 11 langkah pada 0001, penolakan pesanan orang lain dan id tidak ada, pembatalan 0004 digital paid dengan refund + history + dua notifikasi, hilangnya tombol pada status akhir, konfirmasi penerimaan 0002 tunai hingga lunas, serta tanpa overflow horizontal pada 360/768/1280 px.

### Keputusan teknis

1. Tabel transisi di `order-status.ts` adalah satu-satunya sumber aturan; `getAllowedActions` hanya menerjemahkan `getAllowedTransitions` menjadi tombol sehingga Fase 6 dapat memakai pemetaan yang sama.
2. `transitionOrder` menerima `userId` dan actor, bukan sekadar actor, sehingga identitas aktor diverifikasi terhadap peran dan `canAccessOrder` sebelum penulisan.
3. Refund dan penandaan tunai dilakukan dalam satu alur transisi bersama `OrderStatusHistory` dan notifikasi sebelum `validateDataIntegrity`, menjaga konsistensi `paymentStatus`, status `Payment`, dan status akhir pesanan.
4. Modal konfirmasi memakai alasan opsional untuk customer dan wajib bila aturan status memintanya; teks tombol aksi berasal dari label aksi, bukan ditulis manual per status.
5. Tidak ada dependency baru. Halaman yang membaca session dan data memakai `instant = false` serta Suspense sesuai panduan Next.js 16.
6. `applyOrderTransition` tetap murni dan dapat dipakai ulang oleh service mitra/admin pada fase berikutnya tanpa menggandakan validasi status.

### Masalah tersisa

- Pesanan customer yang sudah refunded belum memiliki halaman notifikasi; ini menjadi cakupan Fase 5D.
- `transitionOrder` melakukan beberapa write repository tanpa transaksi; bila salah satu write gagal, write sebelumnya tidak digulung. Ini menjadi bahan keputusan saat migrasi ke backend nyata.
- Aksi partner dan admin belum dipasang ke UI karena di luar cakupan Fase 5C; logika servisnya sudah siap dipakai Fase 6/7.

## Fase 5D - Alamat, profil, dan notifikasi in-app (2026-11-29)

### Perubahan

- Test ditulis lebih dulu (12 skenario merah) untuk CRUD alamat, kepemilikan, validasi Zod, ketahanan salinan alamat pesanan, `updateCustomerProfile`, dan service notifikasi; baru kemudian implementasi hingga hijau.
- `src/schemas/address.ts`, `src/schemas/notification.ts`, dan `src/schemas/auth.ts` menambah skema input alamat, id notifikasi/pengguna, dan `profileSchema` (nama + telepon; email tidak termasuk).
- `src/services/address.service.ts` menambah `createAddress`, `updateAddress`, dan `deleteAddress`. Aktor pelanggan aktif diverifikasi sebagai pemilik; input divalidasi Zod; error repository diteruskan sebagai `Result`. Hapus alamat tidak mengubah `pickupAddress` pesanan lama.
- `src/services/auth.service.ts` menambah `updateCustomerProfile(actorId, input)`: hanya pelanggan aktif, id/email/peran tidak berubah. Karena `validateDataIntegrity` mewajibkan snapshot identitas pesanan cocok dengan data pelanggan, profil yang diubah ikut menyelaraskan `customerNameSnapshot` dan `customerPhoneSnapshot` lewat `order.service.syncCustomerSnapshots`; harga, komisi, dan status pesanan tidak disentuh.
- `src/services/order.service.ts` menambah `syncCustomerSnapshots` dengan validasi Zod `customerSnapshotSyncSchema`; hanya menulis ulang pesanan milik pelanggan yang bersangkutan bila snapshot benar-benar berbeda.
- `src/services/notification.service.ts` baru: `listForUser`, `countUnreadForUser`, `getInbox`, `markAsRead`, dan `markAllAsRead`, semuanya terfilter menurut `userId` dengan validasi kepemilikan dan idempoten untuk notifikasi yang sudah dibaca.
- `src/hooks/use-address-book.ts` dan `src/hooks/use-notifications.ts` menjadi satu-satunya jalur UI ke service; keduanya memakai `useServiceQuery` sehingga mengikuti event perubahan data lintas tab.
- `src/providers/session-provider.tsx` menambah `updateProfile` agar nama di sidebar/header langsung segar setelah simpan; session tetap di sessionStorage.
- `src/components/ui/confirm-dialog.tsx` menerima `showNote={false}` untuk konfirmasi hapus alamat yang tidak memerlukan alasan.
- `/customer/addresses` tidak lagi `TEMPORARY`: daftar kartu, formulir RHF+Zod, tombol Ubah/Hapus, konfirmasi hapus, toast, skeleton, error + Coba Lagi, dan empty state.
- `/customer/profile` tidak lagi `TEMPORARY`: formulir nama/telepon dengan error inline, email readonly disertai penjelasan, info akun, dan pintasan Kelola Alamat.
- `src/components/layout/notification-bell.tsx` dipasang di sidebar desktop dan header mobile: badge jumlah belum dibaca, daftar notifikasi, tandai satu, tandai semua, tautan ke detail pesanan untuk customer, Escape dan klik luar, serta bottom sheet di layar kecil.
- Penanda `TEMPORARY` pada seluruh halaman customer sudah dihapus. Penanda pada halaman partner/admin sengaja dipertahankan untuk Fase 6/7 dan tetap dicatat di sini sesuai aturan.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 20 file test, 139 test lulus (20 test baru/diperluas untuk Fase 5D) |
| `npm run build` | Berhasil; 32 rute statis/Partial Prerender |
| Uji browser Edge headless lewat CDP | 13 skenario lulus, 0 error konsol |

Skenario browser yang diuji: login dan badge dua notifikasi seed, daftar empat alamat seed, tambah/ubah/hapus alamat dengan refresh dan konfirmasi tanpa catatan, ketahanan salinan alamat pesanan 0004, error inline alamat dan profil tanpa penulisan data, ubah profil dengan email tidak berubah dan tersimpan setelah refresh, pembatalan pesanan yang menambah notifikasi, tandai satu lalu tandai semua dengan badge tersimpan, sinkronisasi dua tab, tanpa overflow 360/768/1280 px (termasuk panel notifikasi), dan regresi katalog/dashboard/detail pesanan.

### Keputusan teknis

1. `useAddressBook` dipilih agar tidak bentrok dengan `useCustomerAddresses` yang dipakai checkout; keduanya memanggil service yang sama.
2. Profil diubah lewat `SessionContext.updateProfile`, bukan tulis repository langsung dari komponen, sehingga status UI dan data tetap satu arah.
3. Snapshot identitas pelanggan pada pesanan ikut diselaraskan karena aturan integritas yang sudah ada mewajibkannya. Ini bukan perubahan harga/komisi/status; salinan alamat dan riwayat status tetap dibekukan. Keputusan ini perlu ditinjau ulang bila snapshot di masa depan diubah menjadi catatan historis murni.
4. `ConfirmDialog` diberi opsi `showNote` agar tombol konfirmasi tidak meminta alasan pada hapus alamat; perilaku dialog lain tidak berubah.
5. Lonceng memakai dua instance dengan `placement` berbeda (sidebar dan header); keduanya memakai hook/service yang sama dan tidak menyimpan data bisnis di JSX.
6. Tidak ada dependency baru. Halaman pembaca data memakai `instant = false` dan Suspense sesuai pola Next.js 16.

### Masalah tersisa

- Halaman partner/admin masih `TEMPORARY` dan menjadi cakupan Fase 6/7.
- `createOrder`, `transitionOrder`, dan `updateCustomerProfile` melakukan beberapa write repository tanpa transaksi; bila salah satu gagal, write sebelumnya tidak digulung. Ini menjadi bahan keputusan saat migrasi ke backend nyata.
- Aksi partner dan admin pada pesanan masih tersedia di service tetapi belum dipasang ke UI.

## Fase 6 - Dashboard mitra (2026-11-29)

### Perubahan

- `docs/DATA-MODEL.md` mendokumentasikan snapshot historis, agregasi pendapatan, mitra nonaktif, dan batasan penulisan data prototype.
- `src/lib/data-integrity.ts` menghitung ulang nilai pesanan dari snapshot yang dibekukan, bukan dari layanan/mitra terkini; tiga test integritas baru menolak manipulasi snapshot harga, komisi, dan relasi.
- `src/lib/auth/permissions.ts` menambah `canManagePartner` untuk membatasi profil/layanan hanya kepada pemilik mitra aktif; transisi pesanan tetap memakai `getAllowedActions` dan `transitionOrder` yang sudah ada.
- `src/services/pricing.service.ts` menambah `summarizePartnerEarnings`: hanya `completed`, angka berasal dari snapshot, ongkir dilaporkan terpisah.
- `src/services/partner.service.ts` menambah `getForOwner`, `getDashboardStats`, `getEarningsForOwner`, `listServicesForOwner`, `createService`, `updateService`, `setServiceActive`, dan `updateProfile`, semuanya terikat pada `ownerId` dan mengembalikan `Result`.
- `src/services/order.service.ts` menambah `listOrdersForPartner` dan `getOrderDetailForPartner`; keduanya membatasi hasil pada pesanan mitra milik aktor. `getOrderDetailForPartner` kini memeriksa owner dari partner pada pesanan, bukan asumsi partner aktif saat ini.
- Skema Zod baru: `src/schemas/service.ts` untuk input layanan dan `src/schemas/partner.ts` untuk formulir profil (area layanan berupa string) serta input service (area layanan berupa array), sehingga resolver React Hook Form tidak mengalami mismatch tipe input/output.
- `src/lib/utils/partner-order-groups.ts` menjadi satu-satunya pengelompokan tab pesanan mitra: baru, penjemputan, diproses, siap, selesai, dan ditutup.
- `src/lib/utils/form-input.ts` menambah parser boolean dan angka yang menerima baik nilai dari `reset` (boolean/number) maupun nilai DOM (string), termasuk desimal koma dan titik. Ini memperbaiki formulir profil yang sebelumnya mengira select bernilai false setelah data seed dimuat.
- Hook baru: `use-partner-dashboard`, `use-partner-orders`, `use-partner-services`, dan `use-partner-profile`; seluruh UI mitra memakai hooks ini dan tidak menyentuh storage/repository.
- Seluruh halaman `src/app/partner/` tidak lagi `TEMPORARY`: dashboard, pesanan masuk, pesanan aktif, detail pesanan dinamis `/partner/orders/[orderId]`, layanan, profil, dan pendapatan. Detail pesanan menampilkan `partnerNameSnapshot` dan seluruh angka historis.
- Komponen mitra baru mencakup StatCard, kartu/daftar/detail/aksi pesanan, tabs kategori, konfirmasi tolak dengan alasan, pengelola layanan dengan arsip bukan hapus, formulir profil, banner mitra nonaktif, dan tampilan pendapatan; loading, error, empty state, toast, dan konfirmasi tersedia.
- `src/components/layout/notification-bell.tsx` mengarahkan notifikasi mitra ke `/partner/orders/${orderId}`.
- `src/components/ui/stat-card.tsx` dipakai bersama oleh dashboard dan pendapatan.

### Verifikasi tooling

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 23 file test, 162 test lulus (20 test baru/diperluas untuk Fase 6) |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender, termasuk `/partner/orders/[orderId]` |
| Uji browser Edge headless lewat CDP | 31 skenario lulus, 0 error konsol |

Skenario browser yang diuji: dashboard Mitra B menampilkan statistik dan pesanan baru, daftar pesanan hanya berisi pesanan B, tab pesanan aktif, kartu membuka detail, aksi tolak menyimpan alasan dan refund digital, tambah layanan baru, pendapatan Mitra B tetap Rp0, angka seed Mitra A, profil usaha tersimpan setelah perbaikan parser boolean, pesanan lama tetap menampilkan nama usaha dan harga snapshot, pendapatan Mitra A sesuai Rp38.000/Rp2.800/Rp25.200, enam halaman mitra tanpa overflow pada 360/768/1280 px, serta tanpa error konsol.

### Keputusan teknis

1. Field harga, komisi, nama layanan, nama mitra, dan ongkir pada pesanan adalah catatan historis murni. Hanya identitas pelanggan yang diselaraskan oleh `syncCustomerSnapshots` sesuai aturan integritas yang sudah ada.
2. `validateDataIntegrity` menghitung ulang dari snapshot pesanan supaya perubahan tarif atau profil tidak membuat data lama dianggap rusak, sambil tetap menolak perubahan angka pesanan yang tidak melalui service.
3. Pendapatan dan statistik hanya menghitung `completed`; komisi dan bersih tidak dihitung ulang dengan tarif saat ini.
4. Mitra nonaktif tidak menerima pesanan baru tetapi tetap boleh menyelesaikan pesanan yang sudah berjalan; transisi status tidak memeriksa `isActive`.
5. Ikon status tetap berada di komponen, sedangkan aturan status tetap satu-satunya di `constants/order-status.ts` dan `order.service.ts`; tidak ada duplikasi aturan di JSX.
6. `canManagePartner` dipakai untuk profil/layanan, sedangkan akses baca pesanan memakai owner partner dari pesanan itu sendiri. RoleGuard browser tetap simulasi dan produksi wajib memeriksa di server.
7. `PartnerProfileFormValues` memakai `serviceAreas` berupa string sedangkan `PartnerProfileInput` memakai array; pemisahan ini menghindari mismatch resolver React Hook Form dengan Zod 4. `partnerProfileInputSchema.safeParse` tetap dipakai sebagai pemeriksaan akhir sebelum service.
8. React Hook Form menerapkan `setValueAs` juga saat `reset`, sehingga parser boolean menerima `true` boolean maupun string `"true"`; parser numerik menerima number maupun string desimal.
9. Operasi baru Fase 6 mengikuti batasan prototype: beberapa penulisan repository tanpa transaksi/rollback. Tidak ada dependency baru dan arsitektur UI → hooks → services → repositories → StorageAdapter tidak diubah.

### Masalah tersisa

- Halaman admin masih `TEMPORARY` dan menjadi cakupan Fase 7.
- Multi-write tanpa rollback masih berlaku untuk pembuatan pesanan, transisi status, sinkronisasi identitas pelanggan, dan operasi mitra; keputusan migrasi backend belum diambil.
- RoleGuard dan pembayaran digital tetap simulasi sisi browser sesuai cakupan prototype.

## CATATAN SESI - Penutupan kerja 2026-11-29

### Fase yang sedang dikerjakan

Fase 6 — Dashboard mitra. Pekerjaan Fase 6 sudah diimplementasikan dan diverifikasi pada sesi ini; sesi dihentikan sebelum memulai Fase 7.

### Sudah selesai dan teruji

- Service owner-scoped untuk profil, layanan, statistik, pendapatan, dan query pesanan mitra; Zod, `Result`, dan `canManagePartner` sudah dipakai.
- Seluruh halaman mitra tidak lagi `TEMPORARY`, termasuk rute dinamis `/partner/orders/[orderId]`; notifikasi mitra menuju detail pesanan.
- Snapshot pesanan, validator integritas, aturan status, dan agregasi pendapatan hanya dari `completed` sudah diuji dengan Vitest.
- Browser Edge headless via CDP: 31/31 skenario lulus, 0 error konsol, termasuk enam halaman mitra pada 360/768/1280 px.
- Perbaikan bug parser `setValueAs` saat `reset` dan penampilan `partnerNameSnapshot` sudah diverifikasi ulang.

### Setengah jadi / belum diuji

- Fase 7 (admin) belum dimulai.
- Aksi Terima dan ubah/arsip layanan diuji di level service, belum lewat klik browser; browser menguji aksi tolak dan tambah layanan.
- Multi-write tanpa rollback masih menjadi batasan prototype; keputusan migrasi backend belum diambil.
- RoleGuard dan pembayaran digital tetap simulasi browser; belum ada verifikasi server-side.

### Hasil empat perintah penutupan

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 23 file test, 162 test lulus |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender |

### Halaman `TEMPORARY` yang tersisa

- `src/app/admin/customers/page.tsx`
- `src/app/admin/orders/page.tsx`
- `src/app/admin/partners/page.tsx`
- `src/app/admin/payments/page.tsx`
- `src/app/admin/settings/page.tsx`

`/admin` hanya redirect ke `/admin/dashboard`, dan `/admin/dashboard` masih memakai `DashboardOverview` generik tanpa penanda `TEMPORARY`.

### Langkah pertama besok

Buka mode Plan untuk Fase 7: baca bagian admin pada `docs/SPEC.md` dan `docs/CHANGELOG.md`, lalu sajikan rencana penggantian kelima halaman `TEMPORARY` di atas beserta test dan risikonya; tunggu persetujuan sebelum Build.

## Review Gate - Kumulatif Fase 1 sampai 5D dan Fase 6 (2026-11-30)

### Verdict

- Fase 1 sampai 5D: **LANJUT**. Entri Fase 1-5D tercatat di `docs/CHANGELOG.md` baris 3-348 dan review kumulatif tercatat di commit `2162fce`. Tidak ada regresi pada alur customer yang teruji.
- Fase 6: **LANJUT**. Delapan acceptance criteria terpenuhi: pesanan customer muncul di mitra yang benar, akses pesanan mitra lain ditolak di UI dan service, perubahan status tersinkron ke customer, layanan dan harga dapat dikelola, riwayat status tersimpan, pendapatan Mitra A bersih Rp25.200 pada seed, semua tombol dan navigasi mitra berfungsi, serta build hijau.

### Verifikasi tooling pada saat review

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 23 file test, 162 test lulus (sebelum dua perbaikan Review Gate) |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender |

Setelah perbaikan di bawah, verifikasi ulang: typecheck lulus, lint lulus, `npm run test` 23 file/163 test lulus (satu test baru), dan `npm run build` berhasil dengan 33 rute.

### Review arsitektur

- UI mitra tidak menyentuh storage atau repository; semua data lewat hook ke service. Tidak ada `any`, duplikasi harga, atau duplikasi aturan status. Ikon status di komponen sesuai keputusan Fase 6, sedangkan label dan tone status tetap dari `constants/order-status.ts`.
- Snapshot harga dan komisi pesanan lama tetap `7.000` dan `10` setelah harga layanan diubah menjadi `9.999` dan tarif komisi menjadi `50` (`src/services/order.service.test.ts`).
- Test sensitif-waktu sudah dipulihkan di commit `8065122` lewat injeksi `now: seedTime`.
- Browser CDP 31/31 dengan 0 error konsol tetap menjadi bukti historis Fase 6; tidak diulang pada review ini.

### Daftar perbaikan dan keputusan

| Prioritas | Temuan | Keputusan |
| --- | --- | --- |
| P2 | Filter `completed` berada di `partner-earnings-view.tsx`, sehingga aturan "hanya completed" duplikat di JSX | **Dikerjakan**: `selectCompletedOrders` di `pricing.service.ts` menjadi satu-satunya pemilih; `summarizePartnerEarnings` memakainya; `order.service.listCompletedOrdersForPartner` dan hook `usePartnerCompletedOrders` dipakai UI. Test service ditambah. Angka Mitra A tetap Rp25.200. |
| P2 | Tidak ada bagian Review Gate di changelog | **Dikerjakan**: bagian ini ditambahkan. |
| P3 | Aksi Terima serta ubah/arsip layanan hanya diuji di level service, belum diklik di browser | **Diterima** untuk prototype; bukti browser historis mencakup aksi tolak dan tambah layanan. |
| P3 | Beberapa penulisan repository tanpa transaksi atau rollback | **Diterima sebagai batasan prototype localStorage**; keputusan migrasi backend belum diambil. |
| P3 | RoleGuard hanya sisi browser dan pembayaran digital tetap simulasi | **Diterima sebagai batasan prototype**; produksi wajib memeriksa izin di server. |
| P3 | Lima halaman admin masih `TEMPORARY` | **Diterima sebagai cakupan Fase 7**, bukan blocker Fase 6. |

Fase 7 belum dimulai. Rencana penggantian kelima halaman admin disajikan di mode Plan dan menunggu persetujuan sebelum Build.

## Fase 6.5A - Kalkulator estimasi berat pelanggan (2026-11-30)

### Cabang dan cakupan

- Cabang: `fase-6-5-penimbangan`, dibuat dari `master` yang bersih sebagai langkah pertama Build.
- Tujuan: pelanggan tanpa timbangan dapat memperkirakan berat cucian dari jumlah pakaian. Tidak ada perubahan model data, status, atau penimbangan mitra.
- `src/lib/constants/garment-weights.ts` menjadi satu-satunya sumber bobot rata-rata per buah (11 jenis sesuai nilai yang ditentukan). Mengubah daftar tidak perlu menyentuh komponen.
- `src/services/pricing.service.ts`: `estimateWeightFromItems` menjumlahkan `jumlah × kgPerItem`, mengabaikan jumlah negatif, nol, `NaN`, `Infinity`, bukan angka, dan jenis tidak dikenal, lalu membulatkan sekali ke 0,1 kg.
- `src/lib/utils/number-input.ts`: `formatWeightInput` menghasilkan string berkoma (misalnya `1,3`) yang kompatibel dengan `parseWeightInput`.
- `src/components/customer/weight-estimator.tsx`: tombol `Hitung dari jumlah pakaian` membuka panel input per jenis, menampilkan estimasi, dan tombol `Gunakan hasil ini` menulis ke field `weightInput`. Teks bantuan menyatakan bahwa ini perkiraan dan berat akhir mengikuti timbangan mitra.
- `src/components/customer/checkout-form.tsx`: petunjuk `Tidak tahu beratnya?` membuka kalkulator yang sama; `setValue(..., { shouldValidate: true, shouldDirty: true })` mengisi kolom yang tetap dapat diedit manual. `PriceSummary` dan alur `calculatePrice` tidak diubah.

### Keputusan teknis

- `@testing-library/react` dan `jsdom` ditambahkan sebagai **devDependency**. Alasan tertulis: pengujian yang diminta mencakup interaksi klik kalkulator hingga terisinya field `react-hook-form`; Vitest sebelumnya hanya berjalan di environment `node` tanpa DOM. Environment `jsdom` dipakai per-file lewat docblock, sehingga test service lain tetap di `node`.
- Jumlah pakaian desimal positif diterima oleh fungsi murni; input UI memakai `step="1"`. Spesifikasi hanya melarang jumlah negatif dan bukan angka.
- Pembulatan dilakukan sekali di akhir dengan koreksi floating point, sehingga `0,9 + 0,15 = 1,05` menjadi `1,1`.
- Tidak ada halaman `TEMPORARY` baru dan tidak ada dependency runtime baru.

### Pengujian

- `src/services/pricing.service.test.ts`: kombinasi `2 kaos + 1 celana panjang + 1 handuk = 1,3 kg`, kosong/nol, negatif/`NaN`/`Infinity`/string/jenis asing diabaikan, pembulatan `1,05 → 1,1` dan `0,05 → 0,1`, serta format `1,3`.
- `src/components/customer/weight-estimator.test.tsx`: render `CheckoutForm` dengan fixture dari `buildSeedData`, klik `Buka kalkulator pakaian`, isi tiga jenis pakaian, klik `Gunakan hasil ini`, lalu memastikan field berisi `1,3` dan masih bisa diubah manual ke `4,2`; test kedua memastikan tombol `Hitung dari jumlah pakaian` membuka panel dan `Batal` menutupnya.
- `vitest.config.ts`: pola `include` diperluas ke `src/**/*.test.tsx`.

### Verifikasi

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 24 file test, 170 test lulus (sebelumnya 23 file/163 test; bertambah 7, tidak ada yang dikurangi) |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender |

Uji manual di checkout dilakukan dengan Edge headless melalui CDP terhadap `next start` produksi: masuk sebagai Pelanggan, membuka katalog → detail mitra → pilih layanan, membuka kalkulator, mengisi 2 kaos + 1 celana panjang + 1 handuk, menerapkan hasil (`1,3`), lalu mengubah manual menjadi `4,2`. Ringkasan harga tetap tampil dan **0 error konsol**.

Fase 6.5A selesai. Fase 7 masih menunggu rencana dan persetujuan terpisah.

## Fase 6.5B - Penimbangan mitra dan penyesuaian harga (2026-11-30)

### Cabang dan cakupan

- Cabang `fase-6-5-penimbangan`; Fase 6.5A sudah di-commit di `994eaa4` dan tidak di-merge ke `master`.
- Domain murni: `src/lib/constants/adjustment-policy.ts` menjadi satu-satunya sumber kebijakan (awal: penimbangan aktif, persetujuan aktif, ambang 20%, kenaikan perlu persetujuan, penurunan otomatis, batas 100 kg) dan `evaluateAdjustment` menjadi satu-satunya penalaran ambang.
- Model baru: `OrderAdjustment`, `Order.actualWeightKg`, `Order.weightVerifiedAt`, `Payment.kind` (`initial|top_up|partial_refund`), status `awaiting_customer_approval`, serta `OrderAction.kind` (`transition|service`). Koleksi baru `ClairWash:order-adjustments`; `schemaVersion` menjadi 2.
- Service: `recordActualWeight`, `approveAdjustment`, `rejectAdjustment`, `calculateAdjustedPrice` (memakai snapshot tarif/minimum/komisi/ongkir yang dibekukan), agregasi `deriveOrderPaymentStatus`, payment `top_up`/`partial_refund`, dan simulasi `simulateTopUpPayment`.
- Penolakan pelanggan dan pembatalan admin pada status menunggu memakai entri `cancel` yang sudah ada; label kontekstual `Tolak Penyesuaian` hanya untuk pelanggan. Tidak ada entri aksi duplikat.
- UI dan hook penyesuaian, termasuk tombol pembayaran kekurangan, tetap menjadi cakupan 6.5C. Tidak ada halaman `TEMPORARY` baru dan tidak ada dependency runtime baru.

### Keputusan teknis

- Hasil penimbangan dengan berat naik tetapi berat tagihan tidak berubah (3,4 kg -> 3,9 kg) tetap dicatat sebagai `naik` dengan `differenceAmount = 0` dan keputusan `diterapkan_otomatis`; integritas memakai `evaluateAdjustment` sebagai acuan hasil, bukan mengulang aturan ambang.
- `Order.paymentStatus` tetap memakai empat nilai lama lewat agregasi seluruh payment; `partial_refund` tidak dihitung sebagai tagihan. Kenaikan setelah persetujuan menghasilkan `top_up` unpaid sehingga pesanan menjadi unpaid sampai kekurangan dibayar.
- Migrasi v1 -> v2 terjadi otomatis di `seedIfNeeded`: pesanan dan riwayat dipertahankan, payment lama diberi `kind: "initial"`, dan koleksi penyesuaian dikosongkan. Versi selain 1 dan 2 tetap di-reseed.
- Penolakan menandai penyesuaian `ditolak` lebih dulu agar validasi integritas `transitionOrder` melihat status akhir yang benar, lalu memakai jalur `cancel` untuk refund. Jika transisi gagal, keputusan dikembalikan ke `menunggu`.
- `docs/SPEC.md` hanya diubah pada bagian 5, 6, 7, dan Lampiran A; angka acuan seed tidak diubah. `AGENTS.md` hanya mendapat satu kalimat tentang lokasi kebijakan penimbangan.

### Pengujian

- `src/lib/constants/adjustment-policy.test.ts`: 16 kombinasi kebijakan, contoh 3,4 -> 3,9/4,5/2,2 kg, batas berat, dan override tanpa mengubah nilai bawaan (termasuk test override di service).
- `src/services/order.service.test.ts`: penimbangan sebelum mencuci, larangan transisi langsung ke pencucian, izin mitra pemilik, approve/reject dengan refund, snapshot tarif dan komisi, top_up/partial_refund, duplikasi dan kasus invalid, semuanya dengan `now` yang diinjeksi.
- `src/services/payment.service.test.ts`: agregasi status, pembangun top_up/partial_refund, dan simulasi kekurangan pembayaran tanpa mengubah payment awal.
- `src/services/migration.service.test.ts`: data v1 tanpa `kind` dan tanpa koleksi penyesuaian tetap mempertahankan seluruh pesanan setelah migrasi; versi asing ditolak.
- `src/lib/data-integrity.test.ts` dan `src/data/seed.test.ts`: invariant penyesuaian, payment kind, waktu verifikasi, seed baru dengan angka acuan lama yang tidak berubah.
- Seluruh test sensitif-waktu memakai `now` yang diinjeksi; tidak ada test yang dihapus atau dilemahkan.

### Verifikasi

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 26 file test, 214 test lulus (baseline 6.5A: 24 file/170 test; bertambah 44) |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender |

Fase 6.5B selesai. Fase 6.5C (hook UI, pratinjau harga kartu mitra, dan alur pembayaran kekurangan) belum dimulai dan menunggu persetujuan terpisah.

## Fase 6.5C - Tampilan penimbangan dan persetujuan

### Perubahan

- `src/services/order.service.ts`: `buildWeightAdjustmentPreview` memakai `parseWeightInput`, `evaluateAdjustment`, dan `calculateAdjustedPrice`; `selectOrderActions` menyaring `getAllowedActions` berdasarkan kebijakan dan keberadaan berat aktual; `CustomerOrderDetail` kini membawa `adjustment` dan seluruh `payments` tanpa menghapus field lama.
- `src/services/payment.service.ts`: `selectAdjustmentPayments` menjadi selector tunggal untuk `top_up` unpaid dan `partial_refund`, dipakai ulang oleh `getPendingTopUpForOrder`.
- `src/hooks/use-weight-adjustment.ts`: hook baru yang meneruskan pratinjau, seleksi aksi, `recordActualWeight`, `approveAdjustment`, `rejectAdjustment`, dan `simulateTopUpPayment` ke UI. UI tidak menyentuh storage maupun repository.
- `src/components/partner/weight-adjustment-card.tsx`: kartu **Catat Berat Timbangan** dengan input koma/titik, pratinjau tarif akhir, dan pesan otomatis/menunggu persetujuan. Tombol berasal dari entri `record_weight` pada `getAllowedActions` melalui `selectOrderActions`.
- `src/components/partner/partner-order-detail.tsx` dan `partner-order-card.tsx`: kartu penimbangan hanya muncul sebelum berat dicatat; status `awaiting_customer_approval` tidak menampilkan aksi mencuci dan diberi penanda **Menunggu persetujuan pelanggan** pada kartu daftar.
- `src/components/customer/adjustment-approval-card.tsx`: kartu persetujuan menampilkan berat perkiraan, berat aktual, total lama/baru, dan selisih; tombol **Setujui Penyesuaian** dan **Tolak Penyesuaian** berasal dari `getAllowedActions`. Tolak memakai `ConfirmDialog` yang menjelaskan pembatalan dan pengembalian digital simulasi.
- `src/components/shared/adjustment-payment-card.tsx`: kartu **Bayar Kekurangan** untuk `top_up` unpaid dan catatan pengembalian sebagian untuk `partial_refund`; dipakai detail customer (dengan tombol simulasi) dan detail partner (tanpa tombol).
- `src/components/shared/adjustment-price-details.tsx`: rincian perkiraan awal dan angka akhir dipakai bersama oleh kedua detail pesanan.
- `src/lib/utils/order-timeline.ts` dan `src/components/customer/order-timeline.tsx`: linimasa menggabungkan riwayat status dengan peristiwa pencatatan berat dan keputusan, diurutkan berdasarkan waktu.
- `src/components/customer/checkout-form.tsx` dan `price-summary.tsx`: teks bantuan bahwa harga akhir mengikuti berat timbangan mitra.
- `src/lib/utils/currency.ts`: `formatSignedRupiah` untuk menampilkan selisih `+Rp7.000`/`-Rp7.000`; berat tampilan memakai `formatWeightInput` agar memakai koma sesuai id-ID.

### Keputusan teknis

- `getAllowedActions` tetap menjadi satu-satunya sumber tombol aksi. `selectOrderActions` hanya memfilter hasilnya; tabel transisi di `order-status.ts` tidak diubah.
- Tombol **Bayar Kekurangan** adalah simulasi pembayaran dari `payment.service`, bukan transisi status, sehingga tidak menambah entri status baru.
- Saat penimbangan aktif dan pesanan berada di `received_at_partner` tanpa berat aktual, `start_washing` disembunyikan sampai penimbangan dicatat. Jika kebijakan `weighingEnabled` dimatikan, perilaku lama dipulihkan tanpa mengubah komponen.
- Semua angka ambang tetap berada di `adjustment-policy.ts`; komponen dan hook tidak memuat literal batas penyesuaian.
- Notifikasi record/approve/reject sudah dibuat service 6.5B untuk kedua pihak; fase ini tidak menambah jalur notifikasi baru.
- Tidak ada dependency baru, tidak ada halaman `TEMPORARY` baru, dan `docs/SPEC.md`/`AGENTS.md` tidak diubah pada fase ini.

### Pengujian

- `src/services/order.service.test.ts`: pratinjau 3,4 -> 3,9 kg (total Rp38.000, selisih Rp0), 4,5 kg (Rp45.000, +Rp7.000, butuh persetujuan), 2,2 kg (Rp31.000, -Rp7.000, otomatis), input invalid, detail membawa `adjustment`/`payments`, dan penghapusan tombol cuci sebelum penimbangan.
- Bukti perubahan kebijakan tanpa ubah komponen: test menaikkan `approvalThresholdPercent` menjadi 50 sementara, memastikan pratinjau 4,5 kg berubah menjadi otomatis, lalu memulihkan nilai bawaan dan memastikan kembali butuh persetujuan.
- `src/services/payment.service.test.ts`: selector `top_up` aktif dan `partial_refund`.
- `src/components/partner/weight-adjustment-card.test.tsx`: kondisi otomatis dan menunggu persetujuan, input koma, serta tombol yang berasal dari aksi.
- `src/components/customer/adjustment-approval-card.test.tsx`: kondisi menunggu (tombol dari aksi dan callback) serta kondisi ditolak (tanpa tombol persetujuan).
- `src/components/shared/adjustment-payment-card.test.tsx`: tombol bayar kekurangan untuk pelanggan dan catatan refund tanpa tombol untuk mitra.
- `src/components/customer/order-timeline.test.tsx`: penggabungan peristiwa penimbangan/keputusan dengan riwayat status dan tampilan linimasa.
- `src/components/customer/weight-estimator.test.tsx` dan `src/lib/utils/currency.test.ts`: teks bantuan checkout serta format selisih Rupiah.
- Tidak ada test lama yang dihapus atau dilemahkan.

### Verifikasi

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 30 file test, 232 test lulus (baseline 6.5B: 26 file/214 test; bertambah 18, tidak ada yang dikurangi) |
| `npm run build` | Berhasil; 33 rute statis/Partial Prerender |

### Uji manual dua tab (belum dijalankan di harness ini)

1. Tab pelanggan membuat pesanan 3,4 kg digital, membayar simulasi, dan melanjutkan sampai `received_at_partner`.
2. Tab mitra membuka detail, mengisi `4,5` pada kartu **Catat Berat Timbangan**, melihat pratinjau Rp45.000/+Rp7.000, lalu mencatat; tab pelanggan menyetujui, membayar kekurangan, lalu mencuci.
3. Ulangi dengan `3,9` kg: total Rp38.000, selisih Rp0, langsung masuk pencucian.
4. Ulangi dengan `2,2` kg: total Rp31.000, selisih -Rp7.000, muncul catatan pengembalian sebagian.
5. Ulangi dengan `4,5` kg lalu **Tolak Penyesuaian**: pesanan batal, payment digital refunded, notifikasi kedua pihak jelas.
6. Periksa tampilan pada lebar 360 px, 768 px, dan 1280 px.

Status uji manual: **BELUM DIUJI** (tidak ada browser interaktif di harness; checklist dipakai pada Review Gate oleh pengguna).

## Fase 7 - Dashboard admin dan alat demo (2026-11-30)

### Perubahan

- `src/services/admin.service.ts`: orkestrasi admin baru untuk statistik, daftar pesanan, detail pesanan, daftar mitra/pelanggan/transaksi, toggel aktif, tandai lunas, pengaturan, ekspor, impor, reset, dan isi ulang seed. Semua aksi memakai `Result`, `Zod`, `validateDataIntegrity`, dan pemeriksaan admin aktif.
- `src/services/order.service.ts`: `getOrderDetailForAdmin` memakai ulang `buildOrderDetail`; `CustomerOrderDetail` kini membawa seluruh `adjustments` secara kronologis selain `adjustment` terpilih.
- `src/services/payment.service.ts`: `buildMarkedPaidPayment` dipakai ulang oleh simulasi pembayaran dan penandaan lunas admin agar payment digital tetap memiliki `reference` saat `paid`.
- `src/schemas/admin.ts` dan `src/schemas/entities.ts`: schema input pengaturan serta `clairWashDataSchema` yang mencakup `orderAdjustments` untuk ekspor/impor penuh.
- `src/hooks/use-admin.ts`, `src/hooks/use-admin-data-tools.ts`: hook query/mutasi admin dan alat demo; impor/reset mengakhiri sesi lalu mengarahkan ke `/login?next=/admin/settings`.
- `src/lib/utils/admin-table.ts`: util pencarian multi-kata, filter status, dan pagination yang dipakai semua tabel admin.
- Halaman `/admin/dashboard`, `/admin/orders`, `/admin/orders/[orderId]`, `/admin/partners`, `/admin/customers`, `/admin/payments`, dan `/admin/settings` menggantikan `ComingSoon`.
- Komponen admin: grid 8 `StatCard`, tabel responsif dengan kartu pada mobile, detail pesanan dengan timeline/riwayat penimbangan/aksi batal beralasan, tabel mitra/pelanggan/transaksi, formulir pengaturan React Hook Form + Zod, dan kartu **Alat Demo** berbingkai kuning dengan tombol Reset merah.
- `src/components/shared/coming-soon.tsx` dihapus karena tidak lagi dipakai; tidak ada penanda `TEMPORARY` atau `ComingSoon` yang tersisa di `src/`.

### Keputusan teknis

- Statistik dan pendapatan memakai `summarizePartnerEarnings` dari `pricing.service.ts`, sehingga hanya pesanan `completed` yang dihitung. `Payment` tidak dijumlahkan sebagai pendapatan.
- Aksi admin tetap berasal dari `getAllowedActions`. Pembatalan pada `awaiting_customer_approval` memakai entri `cancel` yang sudah ada dengan `requiresNote`, tanpa menambah transisi baru.
- `commissionRate` disimpan sebagai persen (`10`), sehingga schema pengaturan membatasi rentang `0` sampai `100`. Perubahan hanya berlaku untuk pesanan baru karena angka lama dibekukan sebagai snapshot.
- Ekspor/impor/reset memakai `ClairWashData` lengkap termasuk `orderAdjustments`; impor divalidasi dengan `clairWashDataSchema`, `validateDataIntegrity`, dan `SCHEMA_VERSION`. Data yang diimpor atau direset mengganti seluruh repository lokal.
- Tidak ada dependency baru, backend, payment gateway asli, API peta, atau WhatsApp yang ditambahkan.

### Pengujian

- `src/services/admin.service.test.ts`: statistik seed (5 order, 3 aktif, 1 completed, Rp38.000, komisi Rp2.800, bersih Rp25.200, ongkir Rp10.000), penolakan aktor non-admin, detail admin dengan penyesuaian, toggle mitra/pelanggan, pembayaran unpaid menjadi lunas, pengaturan tanpa mengubah snapshot lama, serta ekspor/impor/reset yang mencakup `order-adjustments`.
- `src/services/order.service.test.ts`: detail admin untuk pesanan mana pun dan penolakan akses untuk pelanggan; detail membawa riwayat penimbangan lengkap.
- `src/lib/utils/admin-table.test.ts`: pencarian beberapa kata, filter status, dan pagination.
- Komponen admin: daftar pesanan (filter dan pindah halaman), detail pesanan (status menunggu, berat, riwayat, konfirmasi pembatalan beralasan), daftar mitra (konfirmasi nonaktif), daftar pelanggan (aktivasi kembali), daftar transaksi (tandai lunas setelah konfirmasi), formulir pengaturan (koma desimal dan batas 100 persen), serta alat demo (ekspor, impor, reset, isi ulang).
- Tidak ada test lama yang dihapus atau dilemahkan. Baseline 6.5C 30 file/232 test menjadi 39 file/257 test.

### Verifikasi

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | Lulus, tanpa error |
| `npm run lint` | Lulus, tanpa error atau peringatan |
| `npm run test` | 39 file test, 257 test lulus |
| `npm run build` | Berhasil; 34 rute statis/Partial Prerender |

### Acceptance criteria

| Kriteria | Status |
| --- | --- |
| Detail admin menampilkan berat perkiraan/aktual, riwayat penyesuaian, dan status `awaiting_customer_approval` | LULUS (test komponen dan service) |
| Admin membatalkan pesanan `awaiting_customer_approval` dengan alasan wajib | LULUS (test komponen, aturan `requiresNote`) |
| Statistik/pendapatan hanya dari `Order completed` | LULUS (test service) |
| Ekspor/impor/reset mencakup `order-adjustments` | LULUS (test service) |
| Semua halaman admin tidak lagi `ComingSoon` | LULUS (pencarian source dan build 34 rute) |
| Uji manual interaksi browser dan responsivitas 360/768/1280 px | BELUM DIUJI (harness tanpa browser interaktif) |

Fase 7 selesai pada cabang `fase-7-admin`. Belum ada merge ke `master`; uji manual dan Review Gate pengguna masih menunggu.
