import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist } from "next/font/google";
import { APP_NAME } from "@/lib/constants/config";
import { PrototypeBanner } from "@/components/layout/prototype-banner";
import { AppProvider } from "@/providers/app-provider";
import { SessionProvider } from "@/providers/session-provider";
import { ToastProvider } from "@/providers/toast-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} - Laundry on-demand di Palangka Raya`,
  description: `${APP_NAME} adalah prototype marketplace laundry on-demand multi-mitra untuk wilayah simulasi Palangka Raya.`,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-body">
        <ToastProvider>
          <AppProvider>
            <SessionProvider>
              <PrototypeBanner />
              {children}
            </SessionProvider>
          </AppProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
