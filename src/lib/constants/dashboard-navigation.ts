import {
  Building2,
  Home,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MapPin,
  Package,
  Receipt,
  Search,
  Settings,
  User,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types/entities";
import type { NavigationItem } from "./navigation";

export interface DashboardNavigationItem extends NavigationItem {
  icon: LucideIcon;
}

export const dashboardPaths: Record<Role, string> = {
  customer: "/customer/dashboard",
  partner: "/partner/dashboard",
  admin: "/admin/dashboard",
};

export const customerDashboardNavigation: readonly DashboardNavigationItem[] = [
  { href: "/customer/dashboard", label: "Beranda", icon: Home },
  { href: "/laundry", label: "Cari Laundry", icon: Search },
  { href: "/customer/orders", label: "Pesanan Saya", icon: Package },
  { href: "/customer/addresses", label: "Alamat", icon: MapPin },
  { href: "/customer/profile", label: "Profil", icon: User },
];

export const partnerDashboardNavigation: readonly DashboardNavigationItem[] = [
  { href: "/partner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/partner/orders", label: "Pesanan Masuk", icon: Inbox },
  { href: "/partner/orders/active", label: "Pesanan Aktif", icon: ListChecks },
  { href: "/partner/services", label: "Layanan", icon: Wrench },
  { href: "/partner/earnings", label: "Pendapatan", icon: Wallet },
  { href: "/partner/profile", label: "Profil Usaha", icon: Building2 },
];

export const adminDashboardNavigation: readonly DashboardNavigationItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/partners", label: "Data Mitra", icon: Building2 },
  { href: "/admin/customers", label: "Data Pelanggan", icon: Users },
  { href: "/admin/orders", label: "Semua Pesanan", icon: Package },
  { href: "/admin/payments", label: "Transaksi", icon: Receipt },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export const dashboardNavigationByRole: Record<
  Role,
  readonly DashboardNavigationItem[]
> = {
  customer: customerDashboardNavigation,
  partner: partnerDashboardNavigation,
  admin: adminDashboardNavigation,
};
