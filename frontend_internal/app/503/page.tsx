import Link from "next/link";
import { ServerCrash, RefreshCw, Home } from "lucide-react";

export default function ServiceUnavailablePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090d16] text-white px-4 py-12 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-rose-600/10 blur-3xl" />

      <div className="relative w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900/80 p-8 sm:p-10 text-center shadow-2xl backdrop-blur-md">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/30">
          <ServerCrash size={32} />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400">
          Error 503
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          Layanan Sedang Dalam Pemeliharaan
        </h1>
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          Server JDIH sedang mengalami pemeliharaan atau beban tinggi sementara. Silakan coba beberapa saat lagi.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/admin/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-amber-700 transition"
          >
            <RefreshCw size={15} />
            <span>Coba Muat Ulang</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 transition"
          >
            <Home size={15} />
            <span>Halaman Utama</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
