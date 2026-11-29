"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TextInput } from "@/components/ui/text-input";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import { registerCustomerSchema, type RegisterCustomerInput } from "@/schemas/auth";

export function RegisterForm() {
  const { signUp } = useSession();
  const { showToast } = useToast();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterCustomerInput>({
    resolver: zodResolver(registerCustomerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await signUp(values);

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    showToast("Akun pelanggan berhasil dibuat.", "success");
    router.replace("/customer/dashboard");
  });

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
      <Card>
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-navy-900">Daftar Pelanggan</h1>
          <p className="mt-2 text-sm text-body">
            Buat akun pelanggan untuk memesan laundry. Pendaftaran mitra hanya
            tersedia melalui akun demo administrator.
          </p>
          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <TextInput
              label="Nama lengkap"
              autoComplete="name"
              placeholder="Nama Anda"
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <TextInput
              label="Nomor telepon"
              type="tel"
              autoComplete="tel"
              placeholder="08xxxxxxxxxx"
              error={errors.phone?.message}
              {...register("phone")}
            />
            <TextInput
              label="Kata sandi"
              type="password"
              autoComplete="new-password"
              hint="Minimal 8 karakter."
              error={errors.password?.message}
              {...register("password")}
            />
            <TextInput
              label="Konfirmasi kata sandi"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Buat Akun
            </Button>
          </form>
          <p className="mt-5 text-sm text-body">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-semibold text-primary-600 hover:underline">
              Masuk
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
