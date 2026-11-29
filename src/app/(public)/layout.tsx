import type { ReactNode } from "react";
import { PublicShell } from "@/components/layout/public-shell";
import { authNavigation, publicNavigation } from "@/lib/constants/navigation";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <PublicShell publicItems={publicNavigation} authItems={authNavigation}>
      {children}
    </PublicShell>
  );
}
