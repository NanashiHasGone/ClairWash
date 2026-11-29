import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = {
  title: "Daftar - ClairWash",
  description: "Buat akun ClairWash baru.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-center text-sm text-body">Memuat formulir pendaftaran...</p>}>
      <RegisterForm />
    </Suspense>
  );
}
