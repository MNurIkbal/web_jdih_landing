"use client";

import React, { useState } from "react";
import {
  Clock,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  Scale,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useUpdateTahapanPengajuan } from "../hooks/PengajuanPeraturan.hooks";
import { PengajuanPeraturan } from "../types/PengajuanPeraturan.type";

interface TabProsunViewProps {
  draft: PengajuanPeraturan;
  onNext?: () => void;
}

export default function TabProsunView({ draft, onNext }: TabProsunViewProps) {
  const { mutate: updateTahap, isPending: isUpdatingTahap } =
    useUpdateTahapanPengajuan();

  const storageKey = `prosun_kategori_${draft.id}`;
  const [selectedKategori, setSelectedKategori] = useState<
    "Prosun" | "Non-Prosun" | null
  >(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "Prosun" || saved === "Non-Prosun") return saved;
    }
    return null;
  });

  const handleSelectKategori = (kategori: "Prosun" | "Non-Prosun") => {
    setSelectedKategori(kategori);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, kategori);
    }
  };

  const isBelumMasukProsun =
    draft.tahapan === "Pengajuan" || draft.tahapan === "Persetujuan";

  const isSudahLanjutHarmonisasi =
    draft.tahapan === "Harmonisasi" || draft.tahapan === "Penetapan";

  const handleLanjutKeHarmonisasi = () => {
    if (!selectedKategori) {
      toast.error(
        "Silakan pilih kategori Prosun atau Non-Prosun terlebih dahulu!"
      );
      return;
    }

    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Harmonisasi",
          status: "Harmonisasi",
        },
      },
      {
        onSuccess: () => {
          toast.success(
            `Kategori ${selectedKategori} dipilih. Melanjutkan ke Tahap 4: Pembahasan & Harmonisasi!`
          );
          if (onNext) onNext();
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-blue-900">
            Tahap 3: Daftar Program Penyusunan &amp; Non-Program Penyusunan
          </h4>
          <p className="mt-1 text-xs text-blue-700">
            Pilih klasifikasi rancangan peraturan (Program Penyusunan atau
            Non-Program Penyusunan) untuk melanjutkan ke Tahap 4: Pembahasan &amp;
            Harmonisasi.
          </p>
        </div>

        {isBelumMasukProsun ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-800 border border-amber-200 shrink-0">
            <Clock size={14} className="text-amber-600" />
            <span>Menunggu Tahap Persetujuan</span>
          </span>
        ) : isSudahLanjutHarmonisasi ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-2xs shrink-0">
            <CheckCircle2 size={15} className="text-emerald-600" />
            <span>Telah Dilanjutkan ke Pembahasan &amp; Harmonisasi</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={isUpdatingTahap || !selectedKategori}
            onClick={handleLanjutKeHarmonisasi}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm transition shrink-0 ${
              !selectedKategori
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            }`}
          >
            <span>
              {isUpdatingTahap
                ? "Memproses..."
                : "Lanjut ke Pembahasan & Harmonisasi"}
            </span>
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {isBelumMasukProsun && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">
              Pemilihan Prosun &amp; Non-Prosun Dinonaktifkan
            </p>
            <p className="mt-0.5 text-amber-800">
              Dokumen belum disetujui pada{" "}
              <strong>Tahap 2: Persetujuan</strong>. Selesaikan persetujuan
              admin terlebih dahulu.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <button
          type="button"
          disabled={isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${
            selectedKategori === "Prosun"
              ? "border-blue-600 bg-blue-50/60 shadow-md ring-2 ring-blue-500/20"
              : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/50 shadow-sm"
          } ${
            isBelumMasukProsun || isSudahLanjutHarmonisasi
              ? "opacity-60 cursor-not-allowed"
              : "cursor-pointer"
          }`}
        >
          <div className="flex w-full items-center justify-between mb-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${
                selectedKategori === "Prosun"
                  ? "bg-blue-600 text-white"
                  : "bg-blue-50 text-blue-600 group-hover:bg-blue-100"
              }`}
            >
              <Scale size={22} />
            </div>
            {selectedKategori === "Prosun" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white">
                <CheckCircle2 size={13} />
                Dipilih
              </span>
            )}
          </div>
          <h5 className="text-base font-bold text-slate-900">
            Program Penyusunan
          </h5>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Rancangan peraturan perundang-undangan yang telah terdaftar dan
            direncanakan dalam daftar Program Penyusunan tahun berjalan.
          </p>
        </button>

        <button
          type="button"
          disabled={isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Non-Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${
            selectedKategori === "Non-Prosun"
              ? "border-indigo-600 bg-indigo-50/60 shadow-md ring-2 ring-indigo-500/20"
              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50 shadow-sm"
          } ${
            isBelumMasukProsun || isSudahLanjutHarmonisasi
              ? "opacity-60 cursor-not-allowed"
              : "cursor-pointer"
          }`}
        >
          <div className="flex w-full items-center justify-between mb-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${
                selectedKategori === "Non-Prosun"
                  ? "bg-indigo-600 text-white"
                  : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100"
              }`}
            >
              <Sparkles size={22} />
            </div>
            {selectedKategori === "Non-Prosun" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                <CheckCircle2 size={13} />
                Dipilih
              </span>
            )}
          </div>
          <h5 className="text-base font-bold text-slate-900">
            Non-Program Penyusunan
          </h5>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Rancangan peraturan di luar daftar Program Penyusunan yang diajukan
            berdasarkan kebutuhan mendesak atau usulan insidental.
          </p>
        </button>
      </div>
    </div>
  );
}
