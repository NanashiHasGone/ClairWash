# ClairWash - Aturan Project (dimuat setiap sesi)

PROYEK: ClairWash (nama resmi; ganti nama lama LaundryHub jika ditemukan) adalah functional web prototype marketplace laundry on-demand multi-mitra untuk tugas akhir: satu website, tiga dashboard (Customer, Partner, Admin), wilayah simulasi Palangka Raya, semua data dummy. Target: dapat didemonstrasikan langsung, dinamis, responsif, di-deploy ke Vercel, dengan arsitektur siap migrasi ke backend.

SPESIFIKASI: di awal setiap fase, sebelum merencanakan, baca bagian relevan dari docs/SPEC.md (bagian 1 sampai 11, Lampiran A data seed tetap, Lampiran B brief visual, Lampiran C struktur direktori). Jika berbeda dengan file ini, SPEC.md menang untuk data, harga, status, dan seed.

TEKNOLOGI TETAP: Next.js App Router, TypeScript strict, React, Tailwind CSS, Lucide React, Zod, React Hook Form, Vitest, React Context. Data bisnis di localStorage, session di sessionStorage. DILARANG: PHP, MySQL, PostgreSQL, Supabase, backend atau database eksternal, payment gateway asli, API peta atau WhatsApp, Zustand, Redux, dan dependency lain tanpa alasan tertulis.

BAHASA DAN FORMAT: teks UI Bahasa Indonesia; kode dan komentar Bahasa Inggris. Rupiah disimpan sebagai bilangan bulat dan diformat dengan Intl id-ID. Waktu disimpan ISO 8601, ditampilkan zona Asia/Jakarta. Input berat menerima koma maupun titik.

ARSITEKTUR (WAJIB): UI -> hooks -> services -> repository interfaces -> local repositories -> StorageAdapter -> localStorage. UI tidak menyentuh storage atau repository. Tidak ada logika bisnis di JSX. Harga hanya di pricing.service.ts; kebijakan dan ambang penimbangan hanya di constants/adjustment-policy.ts; status hanya di constants/order-status.ts dan order.service.ts; izin hanya di permissions.ts. Service mengembalikan Result; validasi memakai Zod. Halaman yang membaca data adalah Client Component dengan isReady; tanpa middleware untuk auth.

STANDAR: tanpa kode mati, file atau dependency tidak terpakai, dan tombol dekoratif; setiap tombol, formulir, dan navigasi berfungsi; ada loading, error, empty, konfirmasi, dan toast; jangan mengorbankan fungsi demi tampilan; jangan memakai data statis di komponen; tampilan mengikuti Lampiran B; responsif mulai 360px.

CARA KERJA: setiap fase mengikuti Plan -> Implement -> Test -> Review -> Continue.
1. Mulai di mode Plan: baca file terkait dan SPEC.md, sajikan rencana (file, urutan, test, risiko), jangan ubah file, tunggu persetujuan saya.
2. Pindah ke mode Build hanya setelah persetujuan: kerjakan hanya cakupan fase yang diminta, jangan fase berikutnya, jangan membangun seluruh aplikasi sekaligus.
3. Test: jalankan typecheck, lint, test, dan build pada fase yang relevan; perbaiki sampai bersih. Jangan menghapus atau melemahkan test demi hasil hijau.
4. Review: periksa acceptance criteria, regresi, dan duplikasi logika.
5. Laporkan: file dibuat atau diubah; perintah dan hasilnya; acceptance criteria satu per satu (LULUS, GAGAL, atau BELUM DIUJI); masalah tersisa; keputusan teknis. Fitur yang belum diuji tidak boleh dinyatakan selesai. Berhenti dan tunggu persetujuan.
Jangan mengubah arsitektur secara sepihak; jelaskan masalahnya dan minta keputusan. Prioritas P0 lalu P1; P2 hanya atas permintaan tertulis. Halaman sementara ComingSoon wajib berkomentar TEMPORARY dan dicatat di docs/CHANGELOG.md; semuanya diganti sebelum Fase 9 selesai.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
