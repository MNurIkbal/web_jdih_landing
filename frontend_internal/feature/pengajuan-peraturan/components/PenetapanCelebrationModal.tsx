"use client";

import React from "react";
import { createPortal } from "react-dom";
import { CheckCircle2 } from "lucide-react";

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

  const colors = [
    "bg-amber-400",
    "bg-emerald-400",
    "bg-blue-400",
    "bg-rose-400",
    "bg-purple-400",
    "bg-cyan-400",
  ];

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm overflow-hidden">
      {/* Fireworks / Confetti Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 28 }).map((_, i) => {
          const left = `${(i * 37) % 100}%`;
          const top = `${(i * 23) % 90}%`;
          const delay = `${(i % 6) * 0.15}s`;
          return (
            <span
              key={i}
              style={{ left, top, animationDelay: delay }}
              className={`absolute h-3 w-3 rounded-full ${colors[i % colors.length]} animate-ping opacity-80`}
            />
          );
        })}
      </div>

      <div className="relative w-full max-w-md rounded-3xl border border-emerald-500/30 bg-slate-900 p-8 text-center text-white shadow-2xl">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-4 ring-emerald-500/30 animate-bounce">
          <CheckCircle2 size={42} />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
          Selamat &amp; Sukses!
        </p>
        <h3 className="mt-2 text-2xl font-extrabold text-white">
          Peraturan Resmi Ditetapkan &amp; Dipublikasikan!
        </h3>
        <p className="mt-3 text-xs text-slate-300 leading-relaxed">
          Dokumen <strong className="text-white">&ldquo;{judul}&rdquo;</strong> telah berhasil ditetapkan dengan nomor{" "}
          <strong className="text-emerald-400">{nomorResmi}</strong> dan dipublikasikan ke repositori Dokumen Hukum.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-emerald-700 transition cursor-pointer"
        >
          Selesai &amp; Tutup
        </button>
      </div>
    </div>,
    document.body
  );
}
