import {
  ClipboardList,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface IconContentItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const howItWorksSteps: IconContentItem[] = [
  {
    icon: Search,
    title: "Cari mitra terdekat",
    description:
      "Telusuri laundry yang beroperasi di wilayah simulasi Palangka Raya dan bandingkan layanannya.",
  },
  {
    icon: ClipboardList,
    title: "Pilih layanan",
    description:
      "Tentukan jenis layanan, perkiraan berat cucian, serta cara penyerahan yang tersedia.",
  },
  {
    icon: Wallet,
    title: "Konfirmasi dan bayar",
    description:
      "Lihat rincian harga lebih dulu, lalu pilih pembayaran tunai atau simulasi pembayaran digital.",
  },
  {
    icon: Truck,
    title: "Lacak sampai diterima",
    description:
      "Pantau perkembangan pesanan melalui riwayat status sampai cucian kembali ke tangan Anda.",
  },
];

export const advantages: IconContentItem[] = [
  {
    icon: ShieldCheck,
    title: "Mitra mudah dibandingkan",
    description:
      "Profil usaha, jam operasional, dan metode penyerahan ditampilkan secara terbuka.",
  },
  {
    icon: Wallet,
    title: "Rincian harga jelas",
    description:
      "Berat tagihan, biaya antar, dan total terlihat sebelum pesanan dibuat.",
  },
  {
    icon: Clock,
    title: "Status terpantau",
    description:
      "Setiap perubahan status tercatat sehingga alur pesanan dapat diikuti.",
  },
  {
    icon: MapPin,
    title: "Wilayah simulasi",
    description:
      "Seluruh mitra dan alamat berada di Palangka Raya sebagai data contoh.",
  },
];

export const faqItems: FaqItem[] = [
  {
    question: "Apakah ClairWash dapat dipakai untuk pesanan sungguhan?",
    answer:
      "Belum. ClairWash adalah prototype untuk demonstrasi tugas akhir. Seluruh mitra, alamat, dan pesanan adalah data fiktif.",
  },
  {
    question: "Bagaimana cara menentukan harga laundry?",
    answer:
      "Harga dihitung dari berat tagihan dikali harga per kilogram layanan. Berat tagihan adalah nilai terbesar antara berat estimasi yang dibulatkan ke atas dan minimum tagihan layanan.",
  },
  {
    question: "Apakah biaya antar ditambahkan ke semua pesanan?",
    answer:
      "Biaya antar hanya dikenakan untuk metode penjemputan dan pengantaran. Untuk metode drop-off dan ambil sendiri, biaya antar tidak ditambahkan.",
  },
  {
    question: "Bagaimana pembayaran digital bekerja di prototype ini?",
    answer:
      "Pembayaran digital disimulasikan dengan tombol Simulasikan Pembayaran Berhasil. Prototype tidak meminta nomor kartu, PIN, atau data pembayaran sungguhan.",
  },
  {
    question: "Di mana data pesanan disimpan?",
    answer:
      "Data disimpan di browser Anda menggunakan localStorage. Data tidak dikirim ke server dan tidak otomatis berpindah ke perangkat atau domain lain.",
  },
];

export const prototypeScope: IconContentItem[] = [
  {
    icon: MapPin,
    title: "Wilayah simulasi",
    description:
      "Seluruh mitra dan alamat berada di Palangka Raya sebagai data contoh, bukan lokasi usaha sungguhan.",
  },
  {
    icon: ShieldCheck,
    title: "Data fiktif",
    description:
      "Nama usaha, pelanggan, dan pesanan dibuat khusus untuk demonstrasi dan tidak mewakili bisnis nyata.",
  },
  {
    icon: Wallet,
    title: "Pembayaran simulasi",
    description:
      "Tidak ada gateway pembayaran sungguhan. Pembayaran digital hanya ditandai sebagai simulasi.",
  },
];

export const partnerCalloutIcon = Sparkles;
