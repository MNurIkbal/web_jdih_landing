"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  Scale,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { useUpdateTahapanPengajuan } from "../hooks/PengajuanPeraturan.hooks";
import { PengajuanPeraturan } from "../types/PengajuanPeraturan.type";

interface TabProsunViewProps {
  draft: PengajuanPeraturan;
  readOnly?: boolean;
  onNext?: () => void;
}

export default function TabProsunView({ draft, readOnly = false, onNext }: TabProsunViewProps) {
  const { mutate: updateTahap, isPending: isUpdatingTahap } =
    useUpdateTahapanPengajuan();

  const jenisLower = String((draft as any).jenis || "").toLowerCase();
  const initialKategori: "Prosun" | "Non-Prosun" | null = jenisLower.includes("non")
    ? "Non-Prosun"
    : jenisLower.includes("program penyusunan") || jenisLower.includes("prosun")
      ? "Prosun"
      : null;

  const storageKey = `prosun_kategori_${draft.id}`;
  const alasanStorageKey = `prosun_alasan_${draft.id}`;

  const [selectedKategori, setSelectedKategori] = useState<
    "Prosun" | "Non-Prosun" | null
  >(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "Prosun" || saved === "Non-Prosun") return saved;
    }
    return initialKategori;
  });

  const [originalKategori] = useState<"Prosun" | "Non-Prosun" | null>(() => {
    if (initialKategori) return initialKategori;
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "Prosun" || saved === "Non-Prosun") return saved;
    }
    return null;
  });

  const [alasanPerubahan, setAlasanPerubahan] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(alasanStorageKey) || "";
    }
    return "";
  });

  useEffect(() => {
    if (!selectedKategori && initialKategori) {
      setSelectedKategori(initialKategori);
    }
  }, [initialKategori, selectedKategori]);

  const isChangedByAdmin = Boolean(
    originalKategori && selectedKategori && selectedKategori !== originalKategori
  );

  const handleSelectKategori = (kategori: "Prosun" | "Non-Prosun") => {
    setSelectedKategori(kategori);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, kategori);
    }
  };

  const handleAlasanChange = (val: string) => {
    setAlasanPerubahan(val);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(alasanStorageKey, val);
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

    if (isChangedByAdmin && !alasanPerubahan.trim()) {
      toast.error("Alasan perubahan klasifikasi wajib diisi!");
      return;
    }

    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Harmonisasi",
          status: "Pembahasan & Harmonisasi",
          ...(isChangedByAdmin
            ? { catatan_verifikasi: alasanPerubahan.trim() }
            : {}),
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
            Tahap 3: Daftar Program Penyusunan Peraturan &amp; Non Program Penyusunan Peraturan
          </h4>
          <p className="mt-1 text-xs text-blue-700">
            Pilih klasifikasi rancangan peraturan (Program Penyusunan Peraturan atau
            Non Program Penyusunan Peraturan) untuk melanjutkan ke Tahap 4: Pembahasan &amp;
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
        ) : readOnly ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600 border border-slate-200 shrink-0">
            <span>Mode Lihat (Admin yang memproses)</span>
          </span>
        ) : (
          <button
            type="button"
            disabled={
              isUpdatingTahap ||
              !selectedKategori ||
              (isChangedByAdmin && !alasanPerubahan.trim())
            }
            onClick={handleLanjutKeHarmonisasi}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm transition shrink-0 ${
              !selectedKategori || (isChangedByAdmin && !alasanPerubahan.trim())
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
          disabled={readOnly || isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${
            selectedKategori === "Prosun"
              ? "border-blue-600 bg-blue-50/60 shadow-md ring-2 ring-blue-500/20"
              : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/50 shadow-sm"
          } ${
            readOnly || isBelumMasukProsun || isSudahLanjutHarmonisasi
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
            Program Penyusunan Peraturan
          </h5>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Rancangan peraturan perundang-undangan yang telah terdaftar dan
            direncanakan dalam daftar Program Penyusunan Peraturan tahun berjalan.
          </p>
        </button>

        <button
          type="button"
          disabled={readOnly || isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Non-Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${
            selectedKategori === "Non-Prosun"
              ? "border-indigo-600 bg-indigo-50/60 shadow-md ring-2 ring-indigo-500/20"
              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50 shadow-sm"
          } ${
            readOnly || isBelumMasukProsun || isSudahLanjutHarmonisasi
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
              <FileText size={22} />
            </div>
            {selectedKategori === "Non-Prosun" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                <CheckCircle2 size={13} />
                Dipilih
              </span>
            )}
          </div>
          <h5 className="text-base font-bold text-slate-900">
            Non Program Penyusunan Peraturan
          </h5>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Rancangan peraturan di luar daftar Program Penyusunan Peraturan yang
            diajukan berdasarkan kebutuhan mendesak atau usulan insidental.
          </p>
        </button>
      </div>

      {isChangedByAdmin && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-2.5">
          <label className="block text-sm font-bold text-amber-900">
            Alasan Perubahan Klasifikasi{" "}
            <span className="text-rose-600">*</span>
          </label>
          <p className="text-xs text-amber-800">
            Klasifikasi diubah dari pilihan awal pengaju (
            <strong>
              {originalKategori === "Prosun"
                ? "Program Penyusunan Peraturan"
                : "Non Program Penyusunan Peraturan"}
            </strong>
            ). Wajib sertakan alasan perubahan.
          </p>
          <textarea
            rows={3}
            required
            disabled={readOnly || isBelumMasukProsun || isSudahLanjutHarmonisasi}
            value={alasanPerubahan}
            onChange={(e) => handleAlasanChange(e.target.value)}
            placeholder="Tuliskan alasan perubahan klasifikasi Prosun / Non-Prosun..."
            className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-amber-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
          />
        </div>
      )}
    </div>
  );
}
