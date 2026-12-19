"use client";

import React from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

interface PenetapanCelebrationModalProps {
  open: boolean;
  judul: string;
  nomorResmi: string;
  onClose: () => void;
}

export default function PenetapanCelebrationModal({
  open,
  judul,
  nomorResmi,
  onClose,
}: PenetapanCelebrationModalProps) {
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md overflow-hidden">
      {/* Subtle Institutional Gold & Emerald Radial Glow */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-3xl animate-pulse" />
        <div className="absolute h-[280px] w-[280px] rounded-full bg-amber-500/10 blur-2xl" />
      </div>

      <div className="relative w-full max-w-lg rounded-3xl border border-amber-500/30 bg-gradient-to-b from-slate-900 via-[#0B1220] to-slate-950 p-8 sm:p-10 text-center text-white shadow-[0_0_60px_rgba(16,185,129,0.15)]">
        {/* Top Gold Accent Line */}
        <div className="mx-auto mb-6 h-1 w-20 rounded-full bg-gradient-to-r from-amber-500 via-emerald-400 to-amber-500" />

        {/* Emblem with Subtle Expanding Ring */}
        <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-emerald-400/30 animate-ping" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 text-emerald-400 ring-1 ring-emerald-400/40 shadow-lg">
            <ShieldCheck size={38} />
          </div>
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-400">
          Badan Intelijen Negara • JDIH
        </p>
        <h3 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
          Peraturan Resmi Ditetapkan
        </h3>
        <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
          Dokumen <strong className="text-white">&ldquo;{judul}&rdquo;</strong>{" "}
          telah resmi ditetapkan dan dipublikasikan ke repositori{" "}
          <span className="text-emerald-400 font-semibold">
            Dokumen Hukum
          </span>
          {nomorResmi && nomorResmi !== "-" ? (
            <>
              {" "}
              dengan nomor{" "}
              <strong className="text-amber-300">{nomorResmi}</strong>.
            </>
          ) : (
            "."
          )}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>Status: Ditetapkan &amp; Terpublikasi</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-lg hover:from-emerald-500 hover:to-emerald-600 transition cursor-pointer"
        >
          Selesai &amp; Tutup
        </button>
      </div>
    </div>,
    document.body
  );
}
