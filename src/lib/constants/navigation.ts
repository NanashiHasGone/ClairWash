export interface NavigationItem {
  href: string;
  label: string;
}

export const publicNavigation: NavigationItem[] = [
  { href: "/", label: "Beranda" },
  { href: "/laundry", label: "Cari Laundry" },
  { href: "/how-it-works", label: "Cara Kerja" },
  { href: "/about", label: "Tentang Kami" },
];

export const authNavigation: NavigationItem[] = [
  { href: "/login", label: "Masuk" },
  { href: "/register", label: "Daftar" },
];
