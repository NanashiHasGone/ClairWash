import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Masuk - ClairWash",
  description: "Masuk ke akun ClairWash Anda.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-sm text-body">Memuat formulir masuk...</p>}>
      <LoginForm />
    </Suspense>
  );
}
