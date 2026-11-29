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
