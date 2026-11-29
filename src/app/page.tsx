import { APP_NAME } from "@/lib/constants/config";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900">{APP_NAME}</h1>
        <p className="mt-3 text-base text-slate-600">
          Prototype marketplace laundry on-demand multi-mitra untuk wilayah
          simulasi Palangka Raya.
        </p>
      </div>
    </main>
  );
}
