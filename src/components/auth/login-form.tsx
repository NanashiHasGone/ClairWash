"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TextInput } from "@/components/ui/text-input";
import { useSession } from "@/hooks/use-session";
import { useToast } from "@/hooks/use-toast";
import {
  getDemoAccount,
  QUICK_LOGIN_KEYS,
  type DemoAccountKey,
} from "@/lib/auth/demo-accounts";
import { DEMO_PASSWORD } from "@/lib/auth/password";
import { dashboardPaths } from "@/lib/constants/dashboard-navigation";
import { loginSchema, type LoginInput } from "@/schemas/auth";
import type { User } from "@/types/entities";

function destinationFor(user: User, next: string | null): string {
  if (
    next &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    next !== "/login" &&
    next !== "/register"
  ) {
    return next;
  }

  return dashboardPaths[user.role];
}

export function LoginForm() {
  const { signIn } = useSession();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pendingKey, setPendingKey] = useState<DemoAccountKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const next = searchParams.get("next");
  const reason = searchParams.get("reason");

  useEffect(() => {
    if (reason === "login") {
      showToast("Silakan masuk untuk mengakses halaman tersebut.", "info");
    }
  }, [reason, showToast]);

  function finishLogin(user: User) {
    showToast(`Selamat datang, ${user.fullName}.`, "success");
    router.replace(destinationFor(user, next));
  }

  const onSubmit = handleSubmit(async (values) => {
    const result = await signIn(values.email, values.password);

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    finishLogin(result.value);
  });

  async function quickLogin(key: DemoAccountKey) {
    const account = getDemoAccount(key);
    setPendingKey(key);

    const result = await signIn(account.email, DEMO_PASSWORD);

    setPendingKey(null);

    if (!result.ok) {
      showToast(result.error.message, "error");
      return;
    }

    finishLogin(result.value);
  }

  return (
    <section className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
      <Card>
        <CardContent className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-navy-900">Masuk ke ClairWash</h1>
          <p className="mt-2 text-sm text-body">
            Gunakan akun demo untuk mencoba alur pelanggan, mitra, dan administrator.
          </p>
          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@clairwash.demo"
              error={errors.email?.message}
              {...register("email")}
            />
            <TextInput
              label="Kata sandi"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              error={errors.password?.message}
              {...register("password")}
            />
            <Button type="submit" isLoading={isSubmitting} className="w-full">
              Masuk
            </Button>
          </form>
          <p className="mt-5 text-sm text-body">
            Belum punya akun?{" "}
            <Link href="/register" className="font-semibold text-primary-600 hover:underline">
              Daftar sebagai pelanggan
            </Link>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <h2 className="text-lg font-bold text-navy-900">Akses Demo</h2>
          <p className="mt-2 text-sm leading-relaxed text-body">
            Klik salah satu tombol untuk langsung masuk sebagai peran tersebut.
          </p>
          <div className="mt-5 grid gap-2">
            {QUICK_LOGIN_KEYS.map((key) => {
              const account = getDemoAccount(key);
              return (
                <Button
                  key={key}
                  type="button"
                  variant="secondary"
                  isLoading={pendingKey === key}
                  disabled={pendingKey !== null && pendingKey !== key}
                  onClick={() => quickLogin(key)}
                >
                  Masuk sebagai {account.label}
                </Button>
              );
            })}
          </div>
          <div className="mt-6 rounded-control bg-primary-50 p-4">
            <p className="text-sm font-semibold text-navy-900">
              Kata sandi demo: <code>{DEMO_PASSWORD}</code>
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-body">
              Gunakan hanya untuk prototype. Jangan memakai kata sandi asli Anda.
            </p>
          </div>
          <Link href="/how-it-works" className={`${buttonStyles("ghost", "sm")} mt-4 px-0`}>
            Pelajari cara kerja ClairWash
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
