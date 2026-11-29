# ClairWash

Prototype functional marketplace laundry on-demand multi-mitra untuk tugas akhir. Satu website dengan tiga dashboard (Customer, Partner, Admin), wilayah simulasi Palangka Raya, dan seluruh data bersifat dummy. Proyek ini berjalan sepenuhnya di browser tanpa backend.

## Stack

- Next.js 16.4.6 (App Router), React 19.3.0, TypeScript strict
- Tailwind CSS 4.3.3, Lucide React
- Zod, React Hook Form, `@hookform/resolvers` untuk validasi formulir
- Vitest 5.1.2 untuk pengujian
- React Context untuk state bersama; localStorage/sessionStorage untuk penyimpanan

Toolchain yang dipakai saat inisialisasi: Node.js v22.15.0 dan npm 10.9.2.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat production build |
| `npm run start` | Menjalankan production build |
| `npm run lint` | Memeriksa kode dengan ESLint |
| `npm run typecheck` | Memeriksa tipe dengan `tsc --noEmit` |
| `npm run test` | Menjalankan seluruh test Vitest sekali jalan |

## Konfigurasi

Salin `.env.example` menjadi `.env.local` bila ingin menyesuaikan nilai. Variabel yang dipakai: `NEXT_PUBLIC_DATA_SOURCE=local` dan `NEXT_PUBLIC_APP_NAME=ClairWash`. Tidak ada variabel rahasia yang diperlukan.

## Batasan prototype

Data bisnis disimpan di `localStorage` dan sesi di `sessionStorage`, sehingga data tidak dibagikan antarperangkat atau antardomain. Data akan hilang jika storage browser dihapus. Prototype tidak memakai pembayaran sungguhan, peta, WhatsApp API, atau layanan eksternal lainnya. Autentikasi dan pemeriksaan izin hanya simulasi di browser; implementasi produksi wajib memeriksa keduanya di server.

Fase implementasi dan aturan kerja tercantum di `AGENTS.md`, spesifikasi lengkap di `docs/SPEC.md`, dan riwayat perubahan di `docs/CHANGELOG.md`.
