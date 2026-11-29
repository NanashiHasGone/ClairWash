import type { ReactNode } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import type { NavigationItem } from "@/lib/constants/navigation";

interface PublicShellProps {
  publicItems: NavigationItem[];
  authItems: NavigationItem[];
  children: ReactNode;
}

export function PublicShell({
  publicItems,
  authItems,
  children,
}: PublicShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar publicItems={publicItems} authItems={authItems} />
      <main className="flex-1">{children}</main>
      <Footer items={publicItems} />
    </div>
  );
}
