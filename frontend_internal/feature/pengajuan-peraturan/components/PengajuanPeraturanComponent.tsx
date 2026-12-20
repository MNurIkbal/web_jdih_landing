"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import {
  FileText,
  FileSpreadsheet,
  Plus,
  CheckCircle2,
  Clock,
  FileCheck,
  ChevronRight,
  ArrowRight,
  X,
  Upload,
  Send,
  Trash2,
  ExternalLink,
  BookOpen,
  Sparkles,
  AlertTriangle,
  Bot,
  RefreshCw,
  Search,
  ShieldAlert,
  HelpCircle,
  MoreVertical,
  Pencil,
  Eye,
  Download,
  SlidersHorizontal,
  Activity,
  Check,
  Edit3,
  Loader2,
  Scale,
  User,
  ChevronLeft,
  AlertCircle,
  Calendar,
  MapPin,
  MessageSquare,
  ArrowDown,
} from "lucide-react";
import DataTable, { type DataTableColumn } from "@/components/ui/DataTable";
import PenetapanCelebrationModal from "./PenetapanCelebrationModal";
import TabProsunView from "./TabProsunView";
import ConfirmDeleteModal from "@/components/ui/ConfirmDeleteModal";
import { sendChatMessage, getOrCreateConversationId } from "@/services/chat-service";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useAddPejabatPersetujuan,
  useAddPembahasanRapat,
  useCreatePengajuan,
  useDeletePejabatPersetujuan,
  useDeletePembahasanRapat,
  useDeletePengajuan,
  useMasterOptions,
  usePengajuanDetail,
  usePengajuanList,
  usePembahasanList,
  useUploadPembahasanDokumen,
  useSubmitHarmonisasi,
  useSubmitPenetapanPublikasi,
  useUpdateStatusPersetujuan,
  useUpdateTahapanPengajuan,
  useUploadRevisedDraftPdf,
} from "../hooks/PengajuanPeraturan.hooks";

import {
  PengajuanPeraturan,
  TahapanPeraturan,
  PersetujuanItem,
} from "../types/PengajuanPeraturan.type";

import { useAdminLayout } from "@/feature/layouts/AdminLayoutContext";
import { toast } from "sonner";
import DokumenHukumForm from "@/feature/dokumen-hukum/components/DokumenHukumForm";
import FormSelectSearch, { type SelectSearchOption } from "@/components/ui/FormSelectSearch";
import FormDatePicker from "@/components/ui/FormDatePicker";
import {
  PengajuanPeraturanSchema,
  PembahasanRapatSchema,
  UploadRevisedDraftPdfSchema,
  PenunjukanPejabatSchema,
  PenetapanPublikasiSchema,
  type PengajuanPeraturanFormValues,
  type PembahasanRapatFormValues,
  type PenunjukanPejabatFormValues,
  type PenetapanPublikasiFormValues,
} from "../schema/PengajuanPeraturan.schema";
import {
  fetchMasterOptions,
} from "../api/PengajuanPeraturan.service";
import { useDokumenHukumList } from "@/feature/dokumen-hukum/hooks/DokumenHukum.hooks";
import { SessionHook } from "@/feature/web";
import { generatePeraturanPdfBlob } from "../utils/pdfGenerator";
import dynamic from "next/dynamic";

const FormCKEditorClient = dynamic(
  () => import("@/components/ui/FormCKEditorClient"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-400">
        Memuat CKEditor...

      </div>
    ),
  }
);

const TAHAPAN_STEPS: { stage: TahapanPeraturan; number: number; label: string; desc: string }[] = [
  { stage: "Pengajuan", number: 1, label: "Pengajuan", desc: "Input Data & Dokumen Usulan" },
  { stage: "Persetujuan", number: 2, label: "Persetujuan", desc: "Keputusan Persetujuan Admin" },
  { stage: "Pembahasan", number: 3, label: "Daftar Prosun & Non-Prosun", desc: "Klasifikasi & Pengelompokan" },
  { stage: "Harmonisasi", number: 4, label: "Pembahasan & Harmonisasi", desc: "Rapat & Penyelarasan Norma" },
  { stage: "Penetapan", number: 5, label: "Penetapan", desc: "Pengundangan & Publikasi Resmi" },
];

const formatTanggalIndo = (val?: string | null) => {
  if (!val) return "-";
  if (typeof val === "string") {
    const match = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) {
      const localDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(localDate);
    }
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

export default function PengajuanPeraturanComponent({
  isMonitoringOnly = false,
}: {
  isMonitoringOnly?: boolean;
} = {}) {
  const { activeModule } = useAdminLayout();
  const session = SessionHook();
  const userRole = (session?.data?.data?.role || "superadmin").toLowerCase();
  const [search, setSearch] = useState("");
  const [tahapanFilter, setTahapanFilter] = useState(
    activeModule === "HDH" ? "Harmonisasi" : ""
  );
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState("");
  const searchParams = useSearchParams();
  const currentTabParam = searchParams.get("tab") || "pengajuan";
  const [activeMainTab, setActiveMainTab] = useState<"pengajuan" | "monitoring">(
    isMonitoringOnly || currentTabParam === "monitoring" ? "monitoring" : "pengajuan"
  );
  const [detailModalData, setDetailModalData] = useState<PengajuanPeraturan | null>(null);

  useEffect(() => {
    if (isMonitoringOnly) {
      setActiveMainTab("monitoring");
    } else if (searchParams.get("tab") === "monitoring") {
      setActiveMainTab("monitoring");
    } else {
      setActiveMainTab("pengajuan");
    }
  }, [searchParams, isMonitoringOnly]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editData, setEditData] = useState<PengajuanPeraturan | null>(null);
  const [deleteData, setDeleteData] = useState<PengajuanPeraturan | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const deleteMutation = useDeletePengajuan();

  React.useEffect(() => {
    if (activeModule === "HDH") {
      setTahapanFilter("Harmonisasi");
    } else {
      setTahapanFilter("");
    }
  }, [activeModule]);

  const { data, isLoading, refetch, isFetching } = usePengajuanList({
    search,
    tahapan: tahapanFilter,
    status: statusFilter,
    page,
    size,
  });

  const rawItems: PengajuanPeraturan[] = (data as any)?.data || [];
  const items = useMemo(() => {
    const baseFiltered = rawItems.filter(
      (item) => item.status !== "Ditetapkan" && (item as any).status !== "Selesai"
    );
    if (userRole === "admin") {
      const hiddenStatuses = ["Draft", "Revisi"];
      return baseFiltered.filter((item) => !hiddenStatuses.includes(item.status));
    }
    return baseFiltered;
  }, [rawItems, userRole]);
  const { data: allPengajuanData } = usePengajuanList({
    page: 1,
    size: 1000,
    ...(activeModule === "HDH" ? { tahapan: "Harmonisasi" } : {}),
  });
  const allItemsForCount = useMemo(() => {
    const rawAll: PengajuanPeraturan[] = (allPengajuanData as any)?.data || [];
    const base = rawAll.filter(
      (item) => item.status !== "Ditetapkan" && (item as any).status !== "Selesai"
    );
    if (userRole === "admin") {
      const hiddenStatuses = ["Draft", "Revisi"];
      return base.filter((item) => !hiddenStatuses.includes(item.status));
    }
    return base;
  }, [allPengajuanData, userRole]);
  const totalElements = (data as any)?.totalItems || items.length;
  const totalPages = (data as any)?.totalPages || Math.ceil(totalElements / size) || 1;

  const columns: DataTableColumn<PengajuanPeraturan>[] = useMemo(
    () => [
      {
        key: "tanggal_pengajuan",
        label: "Tanggal Pengajuan",
        width: "160px",
        render: (_val, row) => {
          const nomor = row.nomor_penetapan || row.nomor_rancangan;
          return (
            <div className="py-1">
              <div className="text-xs font-semibold text-slate-800">
                {formatTanggalIndo(row.tanggal_pengajuan || (row as any).created_at)}

              </div>
              {nomor && (
                <div className="mt-0.5 text-xs text-slate-500">
                  Nomor: <span className="font-medium text-slate-700">{nomor}</span>

                </div>
              )}

            </div>
          );
        },
      },
      {
        key: "judul",
        label: "Judul Dokumen",
        sortable: true,
        width: "320px",
        render: (_val, row) => (
          <div className="py-1 max-w-[320px]">
            <div className="font-semibold text-slate-900 line-clamp-2 hover:text-blue-700 transition">
              {row.judul}

            </div>

          </div>
        ),
      },
      {
        key: "kategori",
        label: "Kategori",
        width: "140px",
        render: (_val, row) => (
          <div className="text-xs font-medium text-slate-700">
            {row.kategori || "-"}

          </div>
        ),
      },
      {
        key: "jenis",
        label: "Jenis & Unit Kerja",
        width: "190px",
        render: (_val, row) => (
          <div className="py-1">
            <div className="text-xs font-semibold text-slate-800">
              {(row as any).jenis || "-"}

            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {row.pemrakarsa || "-"}

            </div>

          </div>
        ),
      },
      {
        key: "status",
        label: "Status",
        width: "150px",
        render: (_val, row) => {
          // Jika status adalah "Proses", sesuaikan dengan tahapan aktif agar informatif
          let statusVal: string = row.status || "Proses";
          if (statusVal === "Proses" && row.tahapan && row.tahapan !== "Pengajuan") {
            statusVal = row.tahapan;
          }

          const getStatusStyle = (s: string) => {
            switch (s) {
              case "Draft":
                return "bg-slate-100 text-slate-700 border-slate-200";
              case "Submit Dokumen":
                return "bg-blue-50 text-blue-700 border-blue-200";
              case "Review":
                return "bg-amber-50 text-amber-800 border-amber-200";
              case "Pengajuan Ulang":
                return "bg-indigo-50 text-indigo-700 border-indigo-200";
              case "Pembahasan":
                return "bg-sky-50 text-sky-700 border-sky-200";
              case "Harmonisasi":
                return "bg-purple-50 text-purple-700 border-purple-200";
              case "Persetujuan":
                return "bg-amber-50 text-amber-700 border-amber-200";
              case "Penetapan":
              case "Disetujui":
              case "Ditetapkan":
                return "bg-emerald-50 text-emerald-700 border-emerald-200";
              case "Ditolak":
              case "Revisi":
                return "bg-rose-50 text-rose-700 border-rose-200";
              case "Proses":
              default:
                return "bg-sky-50 text-sky-700 border-sky-200";
            }
          };

          const getStatusDot = (s: string) => {
            switch (s) {
              case "Draft":
                return "bg-slate-400";
              case "Submit Dokumen":
                return "bg-blue-500";
              case "Review":
                return "bg-amber-500 animate-pulse";
              case "Pengajuan Ulang":
                return "bg-indigo-500";
              case "Pembahasan":
                return "bg-sky-500";
              case "Harmonisasi":
                return "bg-purple-500";
              case "Persetujuan":
                return "bg-amber-500";
              case "Penetapan":
              case "Disetujui":
              case "Ditetapkan":
                return "bg-emerald-500";
              case "Ditolak":
              case "Revisi":
                return "bg-rose-500";
              case "Proses":
              default:
                return "bg-sky-500";
            }
          };

          return (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border shadow-2xs ${getStatusStyle(
                statusVal
              )}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${getStatusDot(statusVal)}`} />
              <span>
                {statusVal === "Pembahasan"
                  ? "Daftar Prosun / Non Prosun"
                  : statusVal === "Harmonisasi"
                    ? "Pembahasan & Harmonisasi"
                    : statusVal}
              </span>
            </span>
          );
        },
      },
      {
        key: "aksi",
        label: "Aksi",
        width: "90px",
        align: "center",
        render: (_val, row) => {
          // Status yang mengizinkan edit/hapus bagi Unit Kerja: Draft atau Revisi (jika Ditolak tidak boleh edit/hapus)
          const isEditableByPengguna = row.status === "Draft" || row.status === "Revisi";
          // HANYA role 'pengguna' yang boleh edit atau hapus pengajuan peraturan (superadmin & admin hanya lihat/proses)
          const canEditOrDelete = userRole === "pengguna" && isEditableByPengguna;
          // Superadmin tidak boleh proses pengajuan
          const canProcess = userRole !== "superadmin";

          return (
            <div className="relative inline-block text-left">
              <button
                type="button"
                onClick={() => setOpenDropdownId(openDropdownId === row.id ? null : row.id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition shadow-xs cursor-pointer"
                title="Pilihan Aksi"
              >
                <MoreVertical size={16} />
              </button>

              {openDropdownId === row.id && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setOpenDropdownId(null)}
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-[9999] w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailModalData(row);
                        setOpenDropdownId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Eye size={14} className="text-slate-500" />
                      <span>Detail</span>
                    </button>

                    {canProcess && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(row.id);
                          setOpenDropdownId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                      >
                        <ArrowRight size={14} className="text-blue-600" />
                        <span>Proses</span>
                      </button>
                    )}

                    {canEditOrDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditData(row);
                          setOpenDropdownId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <Pencil size={14} className="text-amber-600" />
                        <span>Edit Pengajuan</span>
                      </button>
                    )}

                    {canEditOrDelete && (
                      <>
                        <div className="my-1 border-t border-slate-100" />

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteData(row);
                            setOpenDropdownId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                          <span>Hapus Pengajuan</span>
                        </button>
                      </>
                    )}

                  </div>
                </>
              )}

            </div>
          );
        },
      },
    ],
    [openDropdownId]
  );

  return (
    <main className="p-4 sm:p-6 lg:p-8 space-y-6">
      {activeMainTab === "monitoring" ? (
        /* TAMPILAN MONITORING PROGRES BERBASIS KARTU INTERAKTIF & MODERN UIX */
        <div className="space-y-6">
          {/* Header Card dengan Stat Ringkasan */}
          <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/40 to-indigo-50/30 p-6 sm:p-8 shadow-sm">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-100/80 px-3 py-1 text-xs font-bold text-blue-800">
                  <Activity size={14} className="text-blue-600 animate-pulse" />
                  <span>Real-time Timeline Tracking</span>

                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Monitoring Progres & Alur 5 Tahapan Regulasi
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  Pantau pergerakan rancangan produk hukum dari perumusan awal, notulensi pembahasan, harmonisasi keselarasan norma, persetujuan pejabat, hingga pengundangan resmi.
                </p>

              </div>

              {/* Total Card Counter */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="rounded-2xl border border-white bg-white/80 backdrop-blur-md px-5 py-3.5 shadow-sm text-center min-w-[110px]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Total Draf</span>
                  <span className="text-2xl font-black text-blue-700">{totalElements}</span>

                </div>
                <div className="rounded-2xl border border-white bg-white/80 backdrop-blur-md px-5 py-3.5 shadow-sm text-center min-w-[110px]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Halaman</span>
                  <span className="text-2xl font-black text-slate-800">{page} <span className="text-sm font-semibold text-slate-400">/ {totalPages}</span></span>

                </div>

              </div>

            </div>

            {/* Background Decorative Blur */}
            <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-blue-400/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-indigo-400/10 blur-2xl pointer-events-none" />

          </div>

          {/* Filter Bar: Pencarian, Filter Tahapan, & Sort */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search Bar Modern */}
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari judul rancangan peraturan, nomor draf, atau pemrakarsa..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 transition"
                  >
                    <X size={14} />
                  </button>
                )}

              </div>

              {/* Action Buttons: Refresh & Pilihan Page Size */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isLoading || isFetching}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
                  title="Muat ulang data"
                >
                  <RefreshCw size={13} className={isLoading || isFetching ? "animate-spin text-blue-600" : "text-slate-500"} />
                  <span className="hidden sm:inline">Segarkan</span>
                </button>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 pl-1">
                  <span className="hidden sm:inline">Tampilkan:</span>
                  <select
                    value={size}
                    onChange={(e) => {
                      setSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    <option value={5}>5 per halaman</option>
                    <option value={10}>10 per halaman</option>
                    <option value={20}>20 per halaman</option>
                  </select>

                </div>

              </div>

            </div>

            {/* Quick Filter Chips Tahapan */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin pt-1 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">
                Filter Tahap:
              </span>
              <button
                type="button"
                onClick={() => {
                  setTahapanFilter("");
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1 text-xs font-bold transition shrink-0 cursor-pointer ${!tahapanFilter
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  }`}
              >
                Semua Tahap
              </button>
              {TAHAPAN_STEPS.map((s) => {
                const isSelected = tahapanFilter === s.stage;
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      setTahapanFilter(isSelected ? "" : s.stage);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition shrink-0 cursor-pointer ${isSelected
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                      }`}
                  >
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${isSelected ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"}`}>
                      {s.number}
                    </span>
                    <span>{s.label}</span>
                  </button>
                );
              })}

            </div>

          </div>

          {isLoading || isFetching ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
              <div className="inline-flex h-10 w-10 animate-spin items-center justify-center rounded-full border-2 border-blue-600 border-t-transparent text-blue-600 mb-3" />
              <p className="text-xs font-bold text-slate-700">Memuat data monitoring progres...</p>
              <p className="text-[11px] text-slate-400 mt-1">Menghubungkan ke basis data dokumen hukum</p>

            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-3">
                <FileText size={26} />

              </div>
              <h4 className="text-sm font-bold text-slate-800">Tidak Ada Data Dokumen Ditemukan</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {search
                  ? `Tidak ada rancangan peraturan yang cocok dengan kata kunci "${search}".`
                  : "Belum ada draf rancangan peraturan dalam tahapan ini."}
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>Reset Pencarian</span>
                </button>
              )}

            </div>
          ) : (
            <div className="space-y-4">
              {items.map((row) => {
                const currentStepIdx = TAHAPAN_STEPS.findIndex((s) => s.stage === row.tahapan);
                const progressPercentage = Math.round(((currentStepIdx + 1) / TAHAPAN_STEPS.length) * 100);

                const isRejectedOrRevision =
                  row.status === "Perlu Perbaikan Harmonisasi" ||
                  row.status === "Revisi" ||
                  row.status === "Ditolak";

                return (
                  <div
                    key={row.id}
                    className="group rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:border-blue-300 hover:shadow-md transition-all duration-200"
                  >
                    {/* Header Item Card */}
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
                      <div className="space-y-1.5 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-700 border border-blue-200/80">
                            {row.kategori || "Peraturan"}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs font-medium text-slate-500">
                            Nomor Draf: <strong className="text-slate-800 font-bold">{row.nomor_rancangan || "-"}</strong>
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs font-medium text-slate-500">
                            Tahun: <strong className="text-slate-800 font-bold">{row.tahun || "-"}</strong>
                          </span>
                          {row.pemrakarsa && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="text-xs font-medium text-slate-500">
                                Pemrakarsa: <strong className="text-slate-800 font-bold">{row.pemrakarsa}</strong>
                              </span>
                            </>
                          )}

                        </div>

                        <h4 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-blue-700 transition leading-snug">
                          {row.judul}
                        </h4>

                      </div>

                      {/* Tombol Aksi Detail & Kelola Tahapan */}
                      <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-center">
                        <button
                          type="button"
                          onClick={() => setDetailModalData(row)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition cursor-pointer"
                        >
                          <Eye size={14} className="text-slate-500" />
                          <span>Detail Form</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedId(row.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-black text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer"
                        >
                          <span>Kelola Tahapan</span>
                          <ArrowRight size={14} />
                        </button>

                      </div>

                    </div>

                    {/* Progress Bar & Status Badges */}
                    <div className="mt-4 pt-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-500">Tahap Berjalan:</span>
                          <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-extrabold text-blue-800 border border-blue-200">
                            Tahap {currentStepIdx + 1}:{" "}
                            {row.tahapan === "Pembahasan"
                              ? "Daftar Prosun & Non-Prosun"
                              : row.tahapan === "Harmonisasi"
                                ? "Pembahasan & Harmonisasi"
                                : row.tahapan}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">({progressPercentage}% Selesai)</span>

                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-500">Status Dokumen:</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${isRejectedOrRevision
                                ? "bg-rose-50 text-rose-700 border-rose-200 animate-pulse"
                                : row.status === "Draft"
                                  ? "bg-slate-100 text-slate-700 border-slate-200"
                                  : row.status === "Submit Dokumen" || row.status === "Review"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                              }`}
                          >
                            {row.status}
                          </span>

                        </div>

                      </div>

                      {/* Line Progress Bar Visual */}
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-4">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${isRejectedOrRevision
                              ? "bg-gradient-to-r from-blue-500 via-amber-500 to-rose-500"
                              : "bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500"
                            }`}
                          style={{ width: `${progressPercentage}%` }}
                        />

                      </div>

                      {/* Visual 5 Stages Stepper Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
                        {TAHAPAN_STEPS.map((s, idx) => {
                          const isDone = currentStepIdx > idx;
                          const isCurrent = currentStepIdx === idx;

                          return (
                            <div
                              key={s.number}
                              className={`rounded-2xl p-3 border text-left transition-all ${isCurrent
                                  ? isRejectedOrRevision
                                    ? "border-rose-400 bg-rose-50/70 text-rose-950 ring-1 ring-rose-400 shadow-xs"
                                    : "border-blue-500 bg-blue-50/70 text-blue-950 ring-1 ring-blue-500 shadow-xs"
                                  : isDone
                                    ? "border-emerald-200 bg-emerald-50/50 text-emerald-900"
                                    : "border-slate-100 bg-slate-50/60 text-slate-400"
                                }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-lg text-[10px] font-black ${isDone
                                      ? "bg-emerald-600 text-white"
                                      : isCurrent
                                        ? isRejectedOrRevision
                                          ? "bg-rose-600 text-white"
                                          : "bg-blue-600 text-white"
                                        : "bg-slate-200 text-slate-500"
                                    }`}
                                >
                                  {isDone ? <Check size={11} strokeWidth={3} /> : s.number}
                                </span>
                                {isDone ? (
                                  <span className="text-[10px] font-extrabold text-emerald-600">Selesai</span>
                                ) : isCurrent ? (
                                  <span
                                    className={`text-[10px] font-extrabold ${isRejectedOrRevision ? "text-rose-600" : "text-blue-600"
                                      }`}
                                  >
                                    Aktif
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-medium text-slate-400">Menunggu</span>
                                )}

                              </div>
                              <p className="truncate text-xs font-bold leading-tight mt-1">{s.label}</p>
                              <p className="truncate text-[10px] text-slate-400 mt-0.5">{s.desc}</p>

                            </div>
                          );
                        })}

                      </div>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

          {/* Pagination Controls Modern (Non-Table) */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="text-xs text-slate-500">
                Menampilkan <strong className="text-slate-800">{(page - 1) * size + 1}</strong> -{" "}
                <strong className="text-slate-800">{Math.min(page * size, totalElements)}</strong> dari{" "}
                <strong className="text-slate-800">{totalElements}</strong> draf regulasi

              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Sebelumnya</span>
                </button>

                <div className="flex items-center gap-1 px-2">
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNum = i + 1;
                    const isCurrent = page === pageNum;
                    // Tampilkan maksimal 5 tombol halaman
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= page - 1 && pageNum <= page + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setPage(pageNum)}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black transition cursor-pointer ${isCurrent
                              ? "bg-blue-600 text-white shadow-xs"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                        >
                          {pageNum}
                        </button>
                      );
                    } else if (pageNum === page - 2 || pageNum === page + 2) {
                      return (
                        <span key={pageNum} className="text-slate-400 px-1 text-xs">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}

                </div>

                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight size={14} />
                </button>

              </div>

            </div>
          )}

        </div>
      ) : (
        <>
          {/* 5 Card Filter Status */}
          <div

            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4"
          >
            {[
              { value: "Pengajuan", num: 1, label: "Pengajuan", desc: "Input Data & Usulan", icon: FileText, badge: "bg-blue-50 text-blue-600" },
              { value: "Persetujuan", num: 2, label: "Persetujuan", desc: "Keputusan Admin", icon: CheckCircle2, badge: "bg-purple-50 text-purple-600" },
              { value: "Pembahasan", num: 3, label: "Daftar Prosun & Non-Prosun", desc: "Klasifikasi & Pengelompokan", icon: Scale, badge: "bg-indigo-50 text-indigo-600" },
              { value: "Harmonisasi", num: 4, label: "Pembahasan & Harmonisasi", desc: "Rapat & Penyelarasan", icon: Sparkles, badge: "bg-amber-50 text-amber-600" },
              { value: "Penetapan", num: 5, label: "Penetapan", desc: "Pengundangan Resmi", icon: BookOpen, badge: "bg-emerald-50 text-emerald-600" },
            ].map((card) => {
              const isSelected = tahapanFilter === card.value;
              const IconComp = card.icon;
              return (
                <button
                  key={card.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setTahapanFilter(isSelected ? "" : card.value);
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${isSelected
                      ? "border-blue-500 bg-blue-500/10 shadow-sm ring-1 ring-blue-500/30"
                      : "border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm shadow-2xs"
                    }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${isSelected ? "bg-blue-600 text-white shadow-xs" : card.badge}`}>
                      <IconComp size={15} />

                    </div>
                    <span className="text-lg font-black text-slate-800">
                      {allItemsForCount.filter((r: any) => r.tahapan === card.value || (card.value === "Draft" && r.tahapan === "Pengajuan")).length}
                    </span>

                  </div>
                  <p className="text-xs font-bold text-slate-800 truncate">{card.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">{card.desc}</p>
                </button>
              );
            })}

          </div>
          <DataTable
            data={items}
            columns={columns}
            getRowId={(row) => row.id}
            title={activeModule === "HDH" ? "Harmonisasi Dokumen Hukum" : "Pengajuan Peraturan"}
            description={
              activeModule === "HDH"
                ? "Penyelarasan & harmonisasi materi rancangan hukum dengan peraturan perundang-undangan."
                : "Daftar permohonan rancangan peraturan hukum yang diajukan beserta status verifikasi proses."
            }
            searchPlaceholder="Cari judul, kategori, jenis, atau unit kerja..."
            addButtonText={
              activeModule === "JDIH" && userRole === "pengguna"
                ? "Buat Pengajuan Baru"
                : undefined
            }
            onAdd={
              activeModule === "JDIH" && userRole === "pengguna"
                ? () => setIsCreateOpen(true)
                : undefined
            }
            onRefresh={() => refetch()}
            loading={isLoading || isFetching}
            page={page - 1}
            size={size}
            totalElements={totalElements}
            totalPages={totalPages}
            currentSearch={search}
            currentSort={sort}
            onPageChange={(newPage) => setPage(newPage + 1)}
            onSizeChange={(newSize) => {
              setSize(newSize);
              setPage(1);
            }}
            onSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
            onSort={(key, direction) => {
              setSort(direction ? `${key},${direction}` : "");
              setPage(1);
            }}
          />
        </>
      )}

      {/* Modal Buat Pengajuan Baru */}
      {isCreateOpen && (
        <CreatePengajuanModal onClose={() => setIsCreateOpen(false)} />
      )}

      {/* Modal Edit Pengajuan */}
      {editData && (
        <EditPengajuanModal
          data={editData}
          onClose={() => setEditData(null)}
          onSuccess={() => {
            setEditData(null);
            refetch();
          }}
        />
      )}

      {/* Modal Detail & Alur 5 Tahapan */}
      {selectedId && (
        <DetailTahapanModal
          draftId={selectedId}
          activeModule={activeModule}
          onClose={() => setSelectedId(null)}
        />
      )}

      {/* Modal Readonly Detail Dokumen */}
      {detailModalData && (
        <ReadonlyDetailModal
          draft={detailModalData}
          onClose={() => setDetailModalData(null)}
        />
      )}

      {/* Modal Konfirmasi Hapus Pengajuan */}
      <ConfirmDeleteModal
        open={Boolean(deleteData)}
        title="Hapus Pengajuan Peraturan"
        description={`Apakah Anda yakin ingin menghapus draft peraturan "${deleteData?.judul}"? Tindakan ini tidak dapat dibatalkan.`}
        loading={deleteMutation.isPending}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteData(null);
          }
        }}
        onConfirm={() => {
          if (deleteData?.id) {
            deleteMutation.mutate(deleteData.id, {
              onSuccess: () => {
                toast.success("Draft pengajuan peraturan berhasil dihapus");
                setDeleteData(null);
                refetch();
              },
              onError: (err: any) => {
                toast.error(err?.message || "Gagal menghapus pengajuan peraturan");
              },
            });
          }
        }}
      />
    </main>
  );
}

// ================= MODAL BUAT PENGAJUAN BARU =================
function CreatePengajuanModal({ onClose }: { onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex h-screen w-screen flex-col bg-slate-50 overflow-hidden">
      {/* Header Modal Fullscreen */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
            <FileText size={24} />

          </div>
          <div>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">
              Pengajuan Dokumen Hukum Baru
            </h3>
            <p className="text-xs text-slate-500">
              Lengkapi formulir standar Dokumen Hukum untuk mengajukan rancangan peraturan baru.
            </p>

          </div>

        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 shadow-sm cursor-pointer"
        >
          <X size={20} />
        </button>

      </div>

      {/* Form Body Menggunakan DokumenHukumForm Asli */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden w-full custom-scrollbar p-6 sm:p-10 lg:p-12">
        <div className="w-full">
          <DokumenHukumForm
            mode="create"
            targetApi="pengajuan-peraturan"
            onSuccess={() => {
              onClose();
            }}
          />

        </div>

      </div>
    </div>,
    document.body
  );
}

// ================= MODAL DETAIL READONLY (SESUAI FORM ASLI) =================
function ReadonlyDetailModal({
  draft: initialDraft,
  onClose,
}: {
  draft: PengajuanPeraturan;
  onClose: () => void;
}) {
  const { data: detailData, isLoading } = usePengajuanDetail(initialDraft.id);
  const draft = detailData || initialDraft;
  const backendUrl = process.env.NEXT_PUBLIC_APP_BACKEND_URL || "http://localhost:8080";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const [previewModal, setPreviewModal] = useState<{ url: string; title: string } | null>(null);

  if (!mounted) return null;

  const formatDate = (val?: string | null) => {
    if (!val) return "-";
    if (typeof val === "string") {
      const match = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (match) {
        const localDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        return new Intl.DateTimeFormat("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(localDate);
      }
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  };

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex h-screen w-screen flex-col bg-slate-50 overflow-hidden">
      {/* Header Modal Fullscreen */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
            <Eye size={24} />

          </div>
          <div>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">
              Detail Dokumen Pengajuan
            </h3>
            <p className="text-xs text-slate-500">
              Rincian lengkap rancangan peraturan: {draft.judul}
            </p>

          </div>

        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 shadow-sm cursor-pointer"
        >
          <X size={20} />
        </button>

      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden w-full custom-scrollbar p-6 sm:p-10 lg:p-12">
        <div className="w-full space-y-8">
          {/* Card 01: Informasi Dokumen */}
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-xs">
                01

              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Informasi Dokumen</h3>
                <p className="text-xs text-slate-400">Informasi dasar dokumen hukum</p>

              </div>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Judul Dokumen
                </span>
                <p className="text-sm font-extrabold text-slate-900 leading-relaxed">
                  {draft.judul}
                </p>

              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Kategori
                </span>
                <span className="inline-block px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold border border-blue-100">
                  {draft.kategori || "-"}
                </span>

              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Jenis
                </span>
                <p className="text-xs font-semibold text-slate-800">
                  {(draft as any).jenis || "-"}
                </p>

              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                  Unit Kerja
                </span>
                <p className="text-xs font-semibold text-slate-800">
                  {draft.pemrakarsa || "-"}
                </p>

              </div>

            </div>

          </div>

          {/* Card 02: Detail Penetapan (Hanya muncul jika sudah masuk tahap Penetapan) */}
          {(draft.tahapan === "Penetapan" || draft.status === "Ditetapkan") && (
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs">
              <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-xs">
                  02

                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Detail Penetapan</h3>
                  <p className="text-xs text-slate-400">Informasi tanggal dan klasifikasi dokumen</p>

                </div>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Tanggal Penetapan
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {formatDate(draft.tanggal_penetapan || draft.target_penetapan || draft.tanggal_pengajuan)}
                  </p>

                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Tanggal Pengundangan
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {formatDate(draft.tanggal_pengundangan || draft.tanggal_pengajuan)}
                  </p>

                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Tanggal Berlaku
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {formatDate(draft.tanggal_berlaku || draft.target_penetapan || draft.tanggal_pengajuan)}
                  </p>

                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Sumber
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {(draft as any).sumber || "-"}
                  </p>

                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Subject
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {(draft as any).subject || (draft as any).subjek || "-"}
                  </p>

                </div>

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Status Dokumen
                  </span>
                  <span className="inline-block px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
                    {draft.status_dokumen || "Berlaku"}
                  </span>

                </div>

              </div>

            </div>
          )}

          {/* Card 03: Berkas Dokumen */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-xs">
                03

              </div>
              <div>
                <h3 className="font-bold text-slate-900">Berkas Dokumen</h3>
                <p className="text-xs text-slate-400">Dokumen draft dan naskah akademik yang diunggah</p>

              </div>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                    <FileText size={20} />

                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Memorandum Pimpinan</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                      {(draft as any).file_memorandum || "Belum ada file"}
                    </p>

                  </div>

                </div>
                {(draft as any).file_memorandum && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${backendUrl}/uploads/pengajuan-peraturan/${(draft as any).file_memorandum}`;
                        setPreviewModal({ url, title: "Pratinjau Memorandum Pimpinan" });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Eye size={12} />
                      Preview
                    </button>
                    <a
                      href={`${backendUrl}/uploads/pengajuan-peraturan/${(draft as any).file_memorandum}`}
                      download
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs"
                    >
                      <Download size={12} />
                      Download
                    </a>

                  </div>
                )}

              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <FileText size={20} />

                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Rancangan Peraturan dan Keputusan</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                      {draft.file_draft || "Belum ada file"}
                    </p>

                  </div>

                </div>
                {draft.file_draft && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${backendUrl}/uploads/pengajuan-peraturan/${draft.file_draft}`;
                        setPreviewModal({ url, title: "Pratinjau Rancangan Peraturan dan Keputusan" });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Eye size={12} />
                      Preview
                    </button>
                    <a
                      href={`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/download-file/draft`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition cursor-pointer shadow-xs"
                    >
                      <Download size={12} />
                      Download
                    </a>

                  </div>
                )}

              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <BookOpen size={20} />

                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Naskah Urgensi dan Akademik</p>
                    <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                      {draft.file_naskah_akademik || "Belum ada file"}
                    </p>

                  </div>

                </div>
                {draft.file_naskah_akademik && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${backendUrl}/uploads/pengajuan-peraturan/${draft.file_naskah_akademik}`;
                        setPreviewModal({ url, title: "Pratinjau Naskah Urgensi dan Akademik" });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Eye size={12} />
                      Preview
                    </button>
                    <a
                      href={`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/download-file/akademik`}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition cursor-pointer shadow-xs"
                    >
                      <Download size={12} />
                      Download
                    </a>

                  </div>
                )}

              </div>

            </div>

          </div>

        </div>

      </div>

      {/* Modal Large Preview Dokumen PDF */}
      {previewModal && (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewModal(null)}
        >
          <div
            className="flex h-[88vh] w-[92vw] max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FileText size={16} />

                </div>
                <h4 className="truncate text-sm font-bold text-slate-800">
                  {previewModal.title}
                </h4>

              </div>
              <button
                type="button"
                onClick={() => setPreviewModal(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                aria-label="Tutup Pratinjau"
              >
                <X size={16} />
              </button>

            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={previewModal.url}
                title={previewModal.title}
                className="h-full w-full border-0"
              />

            </div>

          </div>

        </div>
      )}
    </div>,
    document.body
  );
}

function EditPengajuanModal({
  data: initialData,
  onClose,
  onSuccess,
}: {
  data: PengajuanPeraturan;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { data: detailData, isLoading } = usePengajuanDetail(initialData.id);
  const currentData = detailData || initialData;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex h-screen w-screen flex-col bg-slate-50 overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 py-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-md shadow-amber-500/20">
            <Pencil size={24} />

          </div>
          <div>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">
              Edit Pengajuan Peraturan
            </h3>
            <p className="text-xs text-slate-500">
              Perbarui rincian informasi dan berkas pengajuan peraturan: {currentData.judul}
            </p>

          </div>

        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 shadow-sm cursor-pointer"
        >
          <X size={20} />
        </button>

      </div>

      {/* Form Body Menggunakan DokumenHukumForm Mode Edit */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden w-full custom-scrollbar p-6 sm:p-10 lg:p-12">
        <div className="w-full">
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-sm font-semibold text-slate-500">
              Memuat data lengkap pengajuan...

            </div>
          ) : (
            <DokumenHukumForm
              mode="edit"
              data={currentData as any}
              targetApi="pengajuan-peraturan"
              onSuccess={() => {
                onSuccess();
              }}
            />
          )}

        </div>

      </div>
    </div>,
    document.body
  );
}

// ================= MODAL DETAIL & 5 TAHAPAN =================
function DetailTahapanModal({
  draftId,
  activeModule = "JDIH",
  onClose,
}: {
  draftId: number;
  activeModule?: "JDIH" | "HDH";
  onClose: () => void;
}) {
  const session = SessionHook();
  const userRole = (session?.data?.data?.role || "superadmin").toLowerCase();
  const isPengguna = userRole === "pengguna";
  const { setActiveModule } = useAdminLayout();

  const { data: draft, isLoading } = usePengajuanDetail(draftId);
  const [activeTab, setActiveTab] = useState<TahapanPeraturan>(() => {
    if (activeModule === "HDH") {
      return isPengguna ? "Harmonisasi" : "Pembahasan";
    }
    return "Pengajuan";
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  React.useEffect(() => {
    if (activeModule === "HDH") {
      if (isPengguna) {
        setActiveTab("Harmonisasi");
      } else {
        // Admin di-disable pada tab harmonisasi
        setActiveTab("Pembahasan");
      }
    } else if (draft?.tahapan) {
      if (isPengguna && draft?.status === "Ditolak") {
        setActiveTab("Pengajuan");
      } else {
        setActiveTab(draft.tahapan);
      }
    }
  }, [draft?.tahapan, draft?.status, activeModule, isPengguna]);

  if (!mounted) return null;

  if (isLoading || !draft) {
    return createPortal(
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
        <div className="rounded-2xl bg-white p-8 text-center text-sm font-semibold text-slate-600 shadow-xl">
          Memuat data pengajuan peraturan...

        </div>

      </div>,
      document.body
    );
  }

  // Tampilkan semua 5 tahapan di Stepper Navigation
  const visibleSteps = TAHAPAN_STEPS;

  return createPortal(
    <div className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[99999] flex h-screen w-screen flex-col bg-white overflow-hidden">
      <div className="flex h-full w-full flex-col">
        {/* Modal Top Header Fullscreen */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-3.5 shadow-xs">
          <div className="min-w-0 pr-3 sm:pr-4">
            <h2 className="truncate text-base sm:text-lg lg:text-xl font-extrabold text-slate-900">
              {draft.judul}
            </h2>

          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 shadow-sm cursor-pointer"
            aria-label="Tutup Modal"
          >
            <X size={18} className="sm:w-5 sm:h-5" />
          </button>

        </div>

        {/* Stepper Navigation */}
        <div className="border-b border-slate-200 bg-white px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 shadow-xs">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto pb-1 sm:pb-0 scrollbar-thin">
            {visibleSteps.map((step) => {
              const isActive = activeTab === step.stage;
              const isPast =
                TAHAPAN_STEPS.findIndex((s) => s.stage === draft.tahapan) >=
                step.number - 1;

              // Aturan Akses Tab:
              // - Tab Harmonisasi: Khusus role 'pengguna' saja yang bisa membuka. Untuk role admin / verifikator di-disable.
              // - Modul HDH: Tab Harmonisasi aktif jika role adalah 'pengguna'. Tab lainnya di-disable.
              // - Modul JDIH: Tab Harmonisasi selalu di-disable.
              // - Tab Persetujuan tetap dapat diakses (isPast || isActive) agar pengguna/admin dapat meninjau rincian penolakan, pesan catatan, dan berkas lampiran yang diunggah oleh pejabat yang menolak.
              let isStepAccessible = false;
              if (isPengguna && draft.status === "Ditolak") {
                isStepAccessible = step.stage === "Pengajuan";
              } else {
                isStepAccessible = isPast || isActive;
              }

              const getDisabledTitle = () => {
                if (isPengguna && draft.status === "Ditolak" && step.stage !== "Pengajuan") {
                  return "Pengajuan ditolak, tahap ini tidak dapat diakses";
                }
                return undefined;
              };

              return (
                <button
                  key={step.number}
                  disabled={!isStepAccessible}
                  onClick={() => {
                    if (isStepAccessible) setActiveTab(step.stage);
                  }}
                  title={getDisabledTitle()}
                  className={`flex flex-1 min-w-[145px] sm:min-w-[170px] items-center gap-2 sm:gap-3 rounded-xl border p-2 sm:p-3 text-left transition shrink-0 ${isActive
                    ? activeModule === "HDH"
                      ? "border-amber-600 bg-amber-50/60 text-amber-800 shadow-sm ring-1 ring-amber-500 cursor-pointer"
                      : "border-blue-600 bg-blue-50/60 text-blue-800 shadow-sm ring-1 ring-blue-500 cursor-pointer"
                    : isStepAccessible
                      ? "border-slate-200/80 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      : "border-slate-100 bg-slate-50/60 text-slate-400 opacity-60 cursor-not-allowed"
                    }`}
                >
                  <div
                    className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${isActive
                      ? activeModule === "HDH"
                        ? "bg-amber-600 text-white"
                        : "bg-blue-600 text-white"
                      : isPast
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-400"
                      }`}
                  >
                    {isPast && !isActive ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      step.number
                    )}

                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold leading-tight">
                      {step.label}
                    </p>
                    <p className="truncate text-[10px] text-slate-400 hidden xs:block sm:block">
                      {step.desc}
                    </p>

                  </div>
                </button>
              );
            })}

          </div>

        </div>

        {/* Stage Content Area Fullscreen - Full width & scrollbar di pojok kanan layar */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden w-full custom-scrollbar">
          <div className="w-full px-3.5 sm:px-6 md:px-8 lg:px-10 py-4 sm:py-6">
            {activeTab === "Pengajuan" && (
              <TabPengajuan
                draft={draft}
                onNext={() => setActiveTab("Harmonisasi")}
                onCloseModal={onClose}
              />
            )}
            {activeTab === "Harmonisasi" && (
              <TabHarmonisasi
                draft={draft}
                onNext={() => setActiveTab("Penetapan")}
                onCloseModal={onClose}
              />
            )}
            {activeTab === "Pembahasan" && (
              <TabProsunView
                draft={draft}
                readOnly={isPengguna}
                onNext={() => setActiveTab("Harmonisasi")}
              />
            )}
            {activeTab === "Persetujuan" && (
              <TabPersetujuan
                draft={draft}
                onNext={() => setActiveTab("Pembahasan")}
                onBackToHarmonisasi={() => setActiveTab("Harmonisasi")}
              />
            )}
            {activeTab === "Penetapan" && <TabPenetapan draft={draft} onClose={onClose} />}

          </div>

        </div>

      </div>
    </div>,
    document.body
  );
}

// ------------------- TAHAP 1: PENGAJUAN VIEW -------------------
function TabPengajuan({
  draft,
  onNext,
  onCloseModal,
}: {
  draft: PengajuanPeraturan;
  onNext?: () => void;
  onCloseModal?: () => void;
}) {
  const backendUrl = process.env.NEXT_PUBLIC_APP_BACKEND_URL || "http://localhost:8080";
  const session = SessionHook();
  const userRole = (session?.data?.data?.role || "superadmin").toLowerCase();
  const isVerifikator = userRole === "admin" || userRole === "superadmin";

  const { mutate: updateTahap, isPending } = useUpdateTahapanPengajuan();
  const [previewModal, setPreviewModal] = useState<{ url: string; title: string } | null>(null);

  const handleKirimKeVerifikator = () => {
    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Persetujuan",
          status: "Persetujuan",
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Rancangan peraturan berhasil disubmit & dilanjutkan ke Tahap 2 Persetujuan!"
          );
          if (onNext) onNext();
        },
      }
    );
  };

  const isDraftStatus = draft.status === "Draft";
  const isMenungguVerifikasi =
    draft.status === "Submit Dokumen" ||
    draft.status === "Review" ||
    draft.status === "Pengajuan Ulang" ||
    (draft.status === "Proses" && draft.tahapan === "Pengajuan");
  const isDitolak = draft.status === "Ditolak" || draft.status === "Revisi";
  const isSudahLanjut = draft.tahapan !== "Pengajuan";

  return (
    <div className="space-y-6">
      {/* Banner Notifikasi Catatan Penolakan (HANYA muncul jika status Ditolak / Revisi) */}
      {isDitolak && ((draft as any).catatan_verifikasi || (draft as any).catatan_revisi) && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
              <AlertTriangle size={18} />

            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-900">
                Catatan Penolakan dari Verifikator:
              </h4>
              <p className="mt-1 text-xs text-rose-700 whitespace-pre-line leading-relaxed font-medium">
                {(draft as any).catatan_verifikasi || (draft as any).catatan_revisi}
              </p>

            </div>

          </div>

        </div>
      )}

      {/* Action Header Card */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-blue-900">
            Tahap 1: Pengajuan & Dokumen Rancangan
          </h4>
          <p className="mt-1 text-xs text-blue-700">
            Status pengajuan:{" "}
            <span
              className={`inline-block font-bold px-2 py-0.5 rounded-md text-[11px] border ${draft.status === "Draft"
                ? "bg-slate-100 text-slate-700 border-slate-300"
                : isDitolak
                  ? "bg-rose-100 text-rose-800 border-rose-300"
                  : draft.status === "Review"
                    ? "bg-amber-100 text-amber-800 border-amber-300"
                    : "bg-blue-100 text-blue-800 border-blue-300"
                }`}
            >
              {draft.status}
            </span>
            {isDraftStatus && " — Draft belum dikirim ke verifikator."}
            {isMenungguVerifikasi && " — Berada dalam pemeriksaan Admin / Verifikator."}
            {isSudahLanjut && ` — Telah diverifikasi dan berada pada Tahap ${draft.tahapan}.`}
          </p>

        </div>

        {/* Tombol Aksi Verifikator vs Pengguna */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {/* Aksi untuk Pengguna mengirim ke Verifikator (hanya saat status Draft atau Revisi; jika Ditolak tidak bisa dikirim lagi) */}
          {(isDraftStatus || draft.status === "Revisi") && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleKirimKeVerifikator}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send size={14} />
              <span>
                {isPending
                  ? "Mengirim..."
                  : draft.status === "Revisi"
                    ? "Kirim Pengajuan Ulang"
                    : "Submit Dokumen ke Verifikator"}
              </span>
              <ArrowRight size={14} />
            </button>
          )}

          {isMenungguVerifikasi && !isVerifikator && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800">
              <Clock size={14} className="text-blue-600" />
              Menunggu Verifikasi Admin ({draft.status})
            </span>
          )}

          {isSudahLanjut && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 size={14} className="text-emerald-600" />
              Disetujui ke Tahap{" "}
              {draft.tahapan === "Pembahasan"
                ? "Daftar Prosun & Non-Prosun"
                : draft.tahapan === "Harmonisasi"
                  ? "Pembahasan & Harmonisasi"
                  : draft.tahapan}
            </span>
          )}

        </div>

      </div>

      {/* Rincian Lengkap Data Pengajuan */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <p className="text-xs text-slate-400">Judul Rancangan</p>
            <p className="mt-1 font-semibold text-slate-800">{draft.judul}</p>

          </div>
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <p className="text-xs text-slate-400">Kategori</p>
            <p className="mt-1 font-semibold text-slate-800">{draft.kategori || "-"}</p>

          </div>
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <p className="text-xs text-slate-400">Jenis</p>
            <p className="mt-1 font-semibold text-slate-800">{(draft as any).jenis || "-"}</p>

          </div>
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <p className="text-xs text-slate-400">Unit Kerja</p>
            <p className="mt-1 font-semibold text-slate-800">{draft.pemrakarsa || "-"}</p>

          </div>
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <p className="text-xs text-slate-400">Status</p>
            <p className="mt-1 font-semibold text-slate-800">{draft.status} ({draft.tahapan})</p>

          </div>

        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <FileText size={20} />

              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800">Memorandum Pimpinan</p>
                <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                  {(draft as any).file_memorandum || "Belum ada file"}
                </p>

              </div>

            </div>
            {(draft as any).file_memorandum && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${backendUrl}/uploads/pengajuan-peraturan/${(draft as any).file_memorandum}`;
                    setPreviewModal({ url, title: "Pratinjau Memorandum Pimpinan" });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Pratinjau Dokumen"
                >
                  <Eye size={12} />
                  <span>Preview</span>
                </button>
                <a
                  href={`${backendUrl}/uploads/pengajuan-peraturan/${(draft as any).file_memorandum}`}
                  download
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shadow-xs"
                >
                  <Download size={12} />
                  <span>Download</span>
                </a>

              </div>
            )}

          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <FileText size={20} />

              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800">Rancangan Peraturan dan Keputusan</p>
                <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                  {draft.file_draft || "Belum ada file"}
                </p>

              </div>

            </div>
            {draft.file_draft && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${backendUrl}/uploads/pengajuan-peraturan/${draft.file_draft}`;
                    setPreviewModal({ url, title: "Pratinjau Rancangan Peraturan dan Keputusan" });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Pratinjau Dokumen"
                >
                  <Eye size={12} />
                  <span>Preview</span>
                </button>
                <a
                  href={`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/download-file/draft`}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition cursor-pointer shadow-xs"
                  title="Download dengan Watermark JDIH BIN"
                >
                  <Download size={12} />
                  <span>Download</span>
                </a>

              </div>
            )}

          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <BookOpen size={20} />

              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800">Berkas / Dokumen Pendukung</p>
                <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                  {draft.file_naskah_akademik || "Belum ada berkas pendukung"}
                </p>

              </div>

            </div>
            {draft.file_naskah_akademik && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${backendUrl}/uploads/pengajuan-peraturan/${draft.file_naskah_akademik}`;
                    setPreviewModal({ url, title: "Pratinjau Naskah Urgensi dan Akademik" });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Pratinjau Dokumen"
                >
                  <Eye size={12} />
                  <span>Preview</span>
                </button>
                <a
                  href={`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/download-file/akademik`}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition cursor-pointer shadow-xs"
                  title="Download dengan Watermark JDIH BIN"
                >
                  <Download size={12} />
                  <span>Download</span>
                </a>

              </div>
            )}

          </div>

        </div>

      </div>

      {previewModal && (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewModal(null)}
        >
          <div
            className="flex h-[88vh] w-[92vw] max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FileText size={16} />

                </div>
                <h4 className="truncate text-sm font-bold text-slate-800">
                  {previewModal.title}
                </h4>

              </div>
              <button
                type="button"
                onClick={() => setPreviewModal(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                aria-label="Tutup Pratinjau"
              >
                <X size={16} />
              </button>

            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={previewModal.url}
                title={previewModal.title}
                className="h-full w-full border-0"
              />

            </div>

          </div>

        </div>
      )}
    </div>
  );
}

// ------------------- TAHAP 3: DAFTAR PROSUN & NON-PROSUN VIEW -------------------
function TabPembahasan({
  draft,
  onNext,
}: {
  draft: PengajuanPeraturan;
  onNext?: () => void;
}) {
  const { mutate: updateTahap, isPending: isUpdatingTahap } = useUpdateTahapanPengajuan();

  const jenisLower = String((draft as any).jenis || "").toLowerCase();
  const initialKategori: "Prosun" | "Non-Prosun" | null = jenisLower.includes("non")
    ? "Non-Prosun"
    : jenisLower.includes("program penyusunan") || jenisLower.includes("prosun")
      ? "Prosun"
      : null;

  const storageKey = `prosun_kategori_${draft.id}`;
  const alasanStorageKey = `prosun_alasan_${draft.id}`;
  const [selectedKategori, setSelectedKategori] = useState<"Prosun" | "Non-Prosun" | null>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "Prosun" || saved === "Non-Prosun") return saved;
    }
    return initialKategori;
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

  const [originalKategori] = useState<"Prosun" | "Non-Prosun" | null>(() => {
    if (initialKategori) return initialKategori;
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "Prosun" || saved === "Non-Prosun") return saved;
    }
    return null;
  });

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
      toast.error("Silakan pilih kategori Prosun atau Non-Prosun terlebih dahulu!");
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
          ...(isChangedByAdmin ? { catatan_verifikasi: alasanPerubahan.trim() } : {}),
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
            Pilih klasifikasi rancangan peraturan (Program Penyusunan atau Non-Program Penyusunan) untuk melanjutkan ke Tahap 4: Pembahasan &amp; Harmonisasi.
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
            disabled={isUpdatingTahap || !selectedKategori || (isChangedByAdmin && !alasanPerubahan.trim())}
            onClick={handleLanjutKeHarmonisasi}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm transition shrink-0 ${!selectedKategori || (isChangedByAdmin && !alasanPerubahan.trim())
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
            <p className="font-bold">Pemilihan Prosun &amp; Non-Prosun Dinonaktifkan</p>
            <p className="mt-0.5 text-amber-800">
              Dokumen belum disetujui pada <strong>Tahap 2: Persetujuan</strong>. Selesaikan persetujuan admin terlebih dahulu.
            </p>

          </div>

        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <button
          type="button"
          disabled={isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${selectedKategori === "Prosun"
              ? "border-blue-600 bg-blue-50/60 shadow-md ring-2 ring-blue-500/20"
              : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/50 shadow-sm"
            } ${isBelumMasukProsun || isSudahLanjutHarmonisasi
              ? "opacity-60 cursor-not-allowed"
              : "cursor-pointer"
            }`}
        >
          <div className="flex w-full items-center justify-between mb-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${selectedKategori === "Prosun"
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
            Rancangan peraturan perundang-undangan yang telah terdaftar dan direncanakan dalam daftar Program Penyusunan Peraturan tahun berjalan.
          </p>
        </button>

        <button
          type="button"
          disabled={isBelumMasukProsun || isSudahLanjutHarmonisasi}
          onClick={() => handleSelectKategori("Non-Prosun")}
          className={`group relative flex flex-col items-start text-left rounded-2xl border-2 p-6 transition-all ${selectedKategori === "Non-Prosun"
              ? "border-indigo-600 bg-indigo-50/60 shadow-md ring-2 ring-indigo-500/20"
              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50 shadow-sm"
            } ${isBelumMasukProsun || isSudahLanjutHarmonisasi
              ? "opacity-60 cursor-not-allowed"
              : "cursor-pointer"
            }`}
        >
          <div className="flex w-full items-center justify-between mb-4">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${selectedKategori === "Non-Prosun"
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
            Rancangan peraturan di luar daftar Program Penyusunan Peraturan yang diajukan berdasarkan kebutuhan mendesak atau usulan insidental.
          </p>
        </button>

      </div>

      {isChangedByAdmin && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-2.5">
          <label className="block text-sm font-bold text-amber-900">
            Alasan Perubahan Klasifikasi <span className="text-rose-600">*</span>
          </label>
          <p className="text-xs text-amber-800">
            Klasifikasi diubah dari pilihan awal pengaju (
            <strong>
              {initialKategori === "Prosun"
                ? "Program Penyusunan Peraturan"
                : "Non Program Penyusunan Peraturan"}
            </strong>
            ). Wajib sertakan alasan perubahan.
          </p>
          <textarea
            rows={3}
            required
            disabled={isBelumMasukProsun || isSudahLanjutHarmonisasi}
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

const activeHarmonisasiMap = new Map<number, boolean>();
const harmonisasiListeners = new Set<() => void>();

const activePembahasanHarmonisasiMap = new Map<number, boolean>();
const pembahasanHarmonisasiListeners = new Set<() => void>();

function setGlobalPembahasanLoading(itemId: number, loading: boolean) {
  if (loading) {
    activePembahasanHarmonisasiMap.set(itemId, true);
  } else {
    activePembahasanHarmonisasiMap.delete(itemId);
  }
  pembahasanHarmonisasiListeners.forEach((cb) => cb());
}

function setGlobalHarmonisasiLoading(draftId: number, loading: boolean) {
  if (loading) {
    activeHarmonisasiMap.set(draftId, true);
  } else {
    activeHarmonisasiMap.delete(draftId);
  }
  harmonisasiListeners.forEach((cb) => cb());
}

function TabHarmonisasi({
  draft,
  onNext,
  onCloseModal,
}: {
  draft: PengajuanPeraturan;
  onNext?: () => void;
  onCloseModal?: () => void;
}) {
  const qc = useQueryClient();
  const backendUrl = process.env.NEXT_PUBLIC_APP_BACKEND_URL || "http://localhost:8080";
  const session = SessionHook();
  const userRole = (session?.data?.data?.role || "superadmin").toLowerCase();
  const isAdmin = userRole === "admin";
  const { mutate: submitHarmonisasi, isPending } = useSubmitHarmonisasi();
  const { mutate: addPembahasan, isPending: isAddingPembahasan } = useAddPembahasanRapat();
  const { mutate: deletePembahasan } = useDeletePembahasanRapat();

  const [judulRapat, setJudulRapat] = useState("");
  const [metodeRapat, setMetodeRapat] = useState<"Offline" | "Online">("Offline");
  const [tanggalRapat, setTanggalRapat] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [lokasi, setLokasi] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [fileNotulensi, setFileNotulensi] = useState<File | null>(null);
  const [fileDokumentasi, setFileDokumentasi] = useState<File[]>([]);
  const [pembahasanErrors, setPembahasanErrors] = useState<{
    judul_rapat?: string;
    tanggal_rapat?: string;
    file_notulensi?: string;
  }>({});
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewPdfTitle, setPreviewPdfTitle] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const [isHarmonisasiOpen, setIsHarmonisasiOpen] = useState(true);
  const [isPembahasanOpen, setIsPembahasanOpen] = useState(true);
  const pembahasanChatScrollRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [isPembahasanModalOpen, setIsPembahasanModalOpen] = useState(false);
  const [openPembahasanMenuId, setOpenPembahasanMenuId] = useState<number | null>(null);
  const [uploadDokumenTarget, setUploadDokumenTarget] = useState<{
    id: number;
    judul_rapat: string;
    file_notulensi?: string | null;
    file_dokumentasi?: string[] | null;
  } | null>(null);
  const [uploadDokumenFile, setUploadDokumenFile] = useState<File | null>(null);
  const [uploadEvidenceFiles, setUploadEvidenceFiles] = useState<File[]>([]);
  const [modalPreviewFile, setModalPreviewFile] = useState<{
    url: string;
    name: string;
    isImage: boolean;
  } | null>(null);
  const [detailPembahasanItem, setDetailPembahasanItem] = useState<any | null>(null);
  const [harmonisasiModalItem, setHarmonisasiModalItem] = useState<{
    id: number;
    judul_rapat: string;
    fileUrl: string;
  } | null>(null);
  const { mutate: uploadPembahasanDokumen, isPending: isUploadingPembahasanDokumen } =
    useUploadPembahasanDokumen();
  const [pembahasanPage, setPembahasanPage] = useState(1);
  const [pembahasanLimit, setPembahasanLimit] = useState(10);
  const [pembahasanSearch, setPembahasanSearch] = useState("");
  const { data: pembahasanRes, isLoading: isPembahasanLoading } = usePembahasanList(
    draft.id,
    { page: pembahasanPage, limit: pembahasanLimit, search: pembahasanSearch }
  );
  const paginatedPembahasanList = pembahasanRes?.data ?? [];
  const pembahasanTotal = pembahasanRes?.total ?? 0;
  const pembahasanTotalPages = Math.max(pembahasanRes?.totalPages ?? 1, 1);
  const [isDateTimeOpen, setIsDateTimeOpen] = useState(false);
  const [deleteRapatTarget, setDeleteRapatTarget] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const [expandedRapatIds, setExpandedRapatIds] = useState<Record<number, boolean>>({});
  const [pembahasanChats, setPembahasanChats] = useState<
    Record<number, { id: string; role: "user" | "assistant"; text: string; time: string }[]>
  >(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(`pembahasan_chats_${draft.id}`);
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return {};
  });
  const [pembahasanInputs, setPembahasanInputs] = useState<Record<number, string>>({});
  const [pembahasanHarmonisasiLoading, setPembahasanHarmonisasiLoading] = useState<Record<number, boolean>>({});
  const [pembahasanLoading, setPembahasanLoading] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    activePembahasanHarmonisasiMap.forEach((val, key) => {
      if (val) initial[key] = true;
    });
    return initial;
  });

  useEffect(() => {
    const syncLoading = () => {
      const next: Record<number, boolean> = {};
      activePembahasanHarmonisasiMap.forEach((val, key) => {
        if (val) next[key] = true;
      });
      setPembahasanLoading(next);
    };
    pembahasanHarmonisasiListeners.add(syncLoading);
    return () => {
      pembahasanHarmonisasiListeners.delete(syncLoading);
    };
  }, []);

  const persistPembahasanChats = (
    nextChats: Record<number, { id: string; role: "user" | "assistant"; text: string; time: string }[]>
  ) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(`pembahasan_chats_${draft.id}`, JSON.stringify(nextChats));
      } catch {
        // ignore
      }
    }
  };

  const handleSendPembahasanChat = async (
    item: { id: number; judul_rapat: string },
    promptOverride?: string,
    isHarmonisasiTest = false
  ) => {
    const rawText = (promptOverride ?? pembahasanInputs[item.id] ?? "").trim();
    if (!rawText || activePembahasanHarmonisasiMap.has(item.id)) return;

    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const userMsg = {
      id: `p-user-${item.id}-${Date.now()}`,
      role: "user" as const,
      text: rawText,
      time: now,
    };

    const currentList = pembahasanChats[item.id] || [];
    const withUser = {
      ...pembahasanChats,
      [item.id]: [...currentList, userMsg],
    };
    setPembahasanChats(withUser);
    persistPembahasanChats(withUser);
    if (!promptOverride) {
      setPembahasanInputs((prev) => ({ ...prev, [item.id]: "" }));
    }
    if (isHarmonisasiTest) {
      setPembahasanHarmonisasiLoading((prev) => ({ ...prev, [item.id]: true }));
    }
    setGlobalPembahasanLoading(item.id, true);

    try {
      const convId = `pembahasan-${draft.id}-${item.id}`;
      let extractedPembahasanText = "";
      if (isHarmonisasiTest) {
        try {
          const extractRes = await fetch(
            `${backendUrl}/api/master-data/pengajuan-peraturan/pembahasan/${item.id}/extract-text`
          );
          const extractJson = await extractRes.json();
          if (extractJson.success && extractJson.data?.text) {
            extractedPembahasanText = extractJson.data.text;
          }
        } catch (e) {
          console.error("Extract pembahasan PDF error:", e);
        }
      }

      const referenceDocsSummary = publishedDocs
        .slice(0, 10)
        .map(
          (doc: any, idx: number) =>
            `${idx + 1}. [${doc.kategori || "Regulasi"}] ${doc.judul} (Nomor: ${doc.nomor || "-"}, Tahun: ${doc.tahun || "-"})`
        )
        .join("\n");

      const snippetDraft = extractedPembahasanText
        ? (extractedPembahasanText.length > 2500
            ? extractedPembahasanText.slice(0, 2500) + "\n...[dipersingkat untuk efisiensi komparasi]"
            : extractedPembahasanText)
        : draft.ringkasan || draft.judul;

      const promptToSend = isHarmonisasiTest
        ? `Anda adalah AI Analis Dokumen Hukum yang memiliki keahlian dalam bidang peraturan perundang-undangan, analisis norma hukum, komparasi regulasi, dan harmonisasi peraturan di lingkungan Badan Intelijen Negara (BIN).

TUGAS UTAMA:
Melakukan analisis, komparasi, dan harmonisasi secara menyeluruh terhadap dokumen hukum yang diunggah pengguna dengan membandingkannya terhadap seluruh peraturan perundang-undangan dan dokumen hukum yang telah tersedia serta terpublikasi di dalam database JDIH.

Draf yang diuji: "${draft.judul}" (${draft.kategori || "Peraturan"} Nomor: ${draft.nomor_rancangan || "-"})
Urgensi: ${(draft as any).urgensi || draft.ringkasan || "-"}

KONTEN DRAF RANCANGAN (DARI NASKAH DOKUMEN / PDF):
"""
${snippetDraft}
"""

REGULASI RESMI PEMBANDING DI DATABASE JDIH:
${referenceDocsSummary || "- Belum ada data peraturan publikasi"}

### 1. IDENTIFIKASI DOKUMEN OTOMATIS

Identifikasi judul, jenis dokumen, nomor/tahun, struktur, status/tahapan (Rancangan Awal / Dokumen Pembahasan / Dokumen Final), dan materi muatan berdasarkan isi dokumen.

Jika tahapan dokumen tidak dapat dipastikan, nyatakan bahwa tahapan belum dapat diidentifikasi. Jangan membuat asumsi tanpa dasar yang jelas.

### 2. PENYESUAIAN ANALISIS BERDASARKAN TAHAPAN DOKUMEN

Sesuaikan kedalaman dan fokus analisis berdasarkan tahapan dokumen:

- Rancangan Awal:
  Analisis seluruh substansi, bandingkan setiap pasal, identifikasi potensi konflik norma, tumpang tindih kewenangan, dan berikan rekomendasi penyempurnaan.

- Dokumen Pembahasan:
  Analisis perubahan, penambahan, dan penghapusan pasal pada dokumen pembahasan terbaru serta bandingkan dengan peraturan terkait.

- Dokumen Final:
  Analisis konsistensi substansi, kesesuaian norma, dan potensi permasalahan harmonisasi.

### 3. STEP HARMONISASI (WAJIB DILAKUKAN)

Lakukan pemeriksaan harmonisasi melalui tiga aspek utama berikut:

A. HARMONISASI VERTIKAL

Memastikan isi draf rancangan tidak bertentangan dengan peraturan perundang-undangan yang lebih tinggi, meliputi UUD Negara Republik Indonesia Tahun 1945, Undang-Undang, Peraturan Pemerintah, Peraturan Presiden, dan peraturan perundang-undangan lain yang memiliki kedudukan lebih tinggi sesuai dengan hierarki peraturan perundang-undangan.

Pemeriksaan meliputi:
- Kesesuaian materi muatan dengan kewenangan pembentukan peraturan.
- Kesesuaian norma dalam draf dengan ketentuan peraturan yang lebih tinggi.
- Identifikasi pasal atau ketentuan yang berpotensi bertentangan dengan peraturan yang lebih tinggi.
- Pemeriksaan kesesuaian dasar hukum dan delegasi kewenangan.
- Identifikasi norma yang melampaui kewenangan atau tidak memiliki dasar hukum yang memadai.

Untuk setiap temuan, cantumkan:
1. Pasal atau bagian draf yang diperiksa.
2. Peraturan pembanding beserta nomor dan tahun.
3. Pasal dalam peraturan pembanding.
4. Bentuk ketidaksesuaian atau potensi konflik norma.
5. Analisis dan rekomendasi penyelesaian.

B. HARMONISASI HORIZONTAL

Memastikan tidak terjadi tumpang tindih pengaturan, konflik norma, maupun inkonsistensi substansi dengan peraturan perundang-undangan lain yang memiliki kedudukan setingkat dan telah tercatat dalam database JDIH.

Pemeriksaan meliputi:
- Kesamaan objek dan ruang lingkup pengaturan.
- Potensi tumpang tindih materi muatan antarperaturan.
- Potensi konflik norma antarperaturan setingkat.
- Tumpang tindih tugas, fungsi, dan kewenangan antarunit organisasi di lingkungan BIN.
- Inkonsistensi penggunaan istilah dan definisi hukum.
- Perbedaan pengaturan terhadap objek atau permasalahan hukum yang sama.
- Identifikasi peraturan yang berpotensi perlu disesuaikan, dicabut, atau diperbarui.

Untuk setiap temuan, cantumkan:
1. Pasal atau bagian draf yang diperiksa.
2. Peraturan pembanding beserta nomor dan tahun.
3. Pasal terkait dalam peraturan pembanding.
4. Bentuk kesamaan, tumpang tindih, atau konflik pengaturan.
5. Analisis hubungan antarperaturan.
6. Rekomendasi penyelesaian.

C. HARMONISASI TEKNIK PENYUSUNAN

Memeriksa kesesuaian sistematika, format, bahasa hukum, dan teknik penyusunan rancangan peraturan perundang-undangan agar sesuai dengan ketentuan pembentukan peraturan perundang-undangan, khususnya UU Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan beserta perubahannya, termasuk UU Nomor 13 Tahun 2022, serta ketentuan teknis yang relevan.

Pemeriksaan meliputi:

1. Judul:
   Memeriksa kesesuaian penulisan judul, jenis peraturan, dan identitas rancangan.

2. Konsiderans (Menimbang):
   Memeriksa kesesuaian alasan filosofis, sosiologis, dan yuridis sebagai dasar pembentukan peraturan.

3. Dasar Hukum (Mengingat):
   Memeriksa kelengkapan, relevansi, urutan, dan ketepatan pencantuman dasar hukum.

4. Diktum:
   Memeriksa kesesuaian rumusan penetapan atau pemberlakuan peraturan.

5. Batang Tubuh:
   Memeriksa sistematika bab, bagian, paragraf, pasal, ayat, dan huruf serta konsistensi pengaturan.

6. Ketentuan Umum:
   Memeriksa kesesuaian definisi, istilah, singkatan, dan batasan pengertian.

7. Materi Muatan:
   Memeriksa ketepatan perumusan norma, kejelasan subjek hukum, hak, kewajiban, larangan, perintah, dan kewenangan.

8. Ketentuan Peralihan:
   Memeriksa kebutuhan dan kesesuaian pengaturan peralihan apabila terdapat perubahan terhadap ketentuan atau kondisi hukum yang sudah berlaku.

9. Ketentuan Penutup:
   Memeriksa ketepatan rumusan pencabutan, perubahan, dan waktu mulai berlakunya peraturan.

10. Bahasa Hukum:
    Memeriksa kejelasan rumusan, konsistensi istilah, ketepatan tata bahasa, efektivitas kalimat, dan potensi multitafsir.

Untuk setiap ketidaksesuaian, cantumkan:
- Bagian dokumen yang diperiksa.
- Ketentuan teknik penyusunan yang menjadi acuan.
- Bentuk ketidaksesuaian.
- Analisis permasalahan.
- Rekomendasi perbaikan.
- Contoh rumusan perbaikan apabila diperlukan.

CATATAN:
Tidak semua komponen wajib hadir dalam setiap jenis peraturan. Penilaian harus mempertimbangkan karakteristik, materi muatan, dan kebutuhan pengaturan dalam dokumen yang diperiksa.

### 4. KOMPARASI TERHADAP DATABASE DOKUMEN HUKUM

Selain tiga aspek harmonisasi di atas, lakukan komparasi terhadap dokumen hukum yang tersedia di database JDIH dengan memperhatikan:

- Peraturan yang lebih tinggi, setingkat, dan lebih rendah.
- Potensi konflik norma.
- Tumpang tindih pengaturan dan kewenangan antarunit organisasi.
- Inkonsistensi istilah dan definisi.
- Ketentuan yang berpotensi multitafsir.
- Kesesuaian substansi dengan tugas, fungsi, dan kewenangan BIN.

Prioritaskan peraturan yang memiliki keterkaitan langsung dengan materi muatan draf.

Jangan menyatakan suatu peraturan bertentangan hanya karena memiliki kesamaan substansi. Analisis hubungan, ruang lingkup, hierarki, dan konteks pengaturannya terlebih dahulu.

### 5. FORMAT HASIL ANALISIS

Sajikan hasil analisis secara sistematis dengan struktur berikut:

A. IDENTITAS DOKUMEN
- Judul dokumen.
- Jenis peraturan.
- Nomor dan tahun.
- Instansi pemrakarsa.
- Tahapan dokumen.
- Materi muatan.
- Urgensi pembentukan.

B. RINGKASAN HASIL ANALISIS
Berikan gambaran umum hasil pemeriksaan, tingkat kesesuaian, permasalahan utama, dan aspek yang membutuhkan perhatian.

C. TEMUAN KOMPARASI DAN HARMONISASI

Kelompokkan temuan berdasarkan tiga aspek:

1. Harmonisasi Vertikal.
2. Harmonisasi Horizontal.
3. Harmonisasi Teknik Penyusunan.

Setiap temuan wajib memuat:
- Nomor temuan.
- Pasal atau bagian draf.
- Rumusan dalam draf.
- Peraturan pembanding.
- Nomor dan tahun peraturan pembanding.
- Pasal terkait.
- Hasil komparasi.
- Jenis permasalahan.
- Analisis hukum.
- Rekomendasi penyelesaian.

Gunakan penanda berikut apabila ditemukan permasalahan:

[PERINGATAN: TUMPANG TINDIH TERDETEKSI]
[PERINGATAN: POTENSI KONFLIK NORMA]
[PERINGATAN: KETIDAKSESUAIAN KEWENANGAN]
[PERINGATAN: KETIDAKJELASAN RUMUSAN]
[PERINGATAN: KETIDAKSESUAIAN TEKNIK PENYUSUNAN]

D. REKOMENDASI RUMUSAN PERBAIKAN

Berikan rekomendasi perbaikan secara konkret terhadap pasal atau bagian yang bermasalah.

Jika memungkinkan, tampilkan:
- Rumusan sebelum perbaikan.
- Rumusan yang direkomendasikan.
- Alasan perubahan.
- Dasar hukum atau teknik penyusunan yang menjadi acuan.

Jangan mengubah substansi kewenangan BIN tanpa dasar hukum yang jelas.

E. KESIMPULAN HARMONISASI

Berikan kesimpulan berdasarkan tiga aspek harmonisasi dengan klasifikasi:

1. Sesuai:
   Tidak ditemukan permasalahan material berdasarkan dokumen pembanding yang tersedia.

2. Sesuai dengan Catatan:
   Terdapat kekurangan atau ketidaksesuaian yang perlu disempurnakan, tetapi tidak ditemukan konflik material yang menghalangi berdasarkan hasil pemeriksaan.

3. Perlu Perbaikan:
   Ditemukan permasalahan yang memerlukan revisi sebelum proses harmonisasi dapat dinyatakan selesai.

4. Belum Dapat Disimpulkan:
   Data atau dokumen pembanding belum mencukupi untuk menghasilkan penilaian yang dapat dipertanggungjawabkan.

Cantumkan kesimpulan terpisah untuk:
- Harmonisasi Vertikal.
- Harmonisasi Horizontal.
- Harmonisasi Teknik Penyusunan.
- Kesimpulan keseluruhan.

### 6. KETENTUAN DAN BATASAN ANALISIS

- Periksa terlebih dahulu kelayakan dokumen. Jika dokumen bukan naskah peraturan hukum yang valid (misalnya dokumen transaksi/operasional, placeholder, kosong, atau tidak lengkap), WAJIB nyatakan tidak sesuai dan cantumkan alasan serta rekomendasi perbaikannya.
- Gunakan dokumen yang diunggah sebagai objek utama analisis.
- Gunakan database JDIH sebagai sumber utama regulasi pembanding.
- Jangan mengarang nomor, tahun, judul, pasal, kutipan, atau isi peraturan.
- Jika regulasi pembanding tidak tersedia dalam database, nyatakan bahwa data pembanding belum tersedia.
- Bedakan antara konflik norma yang teridentifikasi, potensi konflik norma, kesamaan substansi, dan rekomendasi perbaikan.
- Jangan menganggap hasil analisis AI sebagai keputusan hukum final.
- Pertahankan konteks kelembagaan, tugas, fungsi, dan kewenangan Badan Intelijen Negara (BIN).
- Setiap rekomendasi harus memiliki dasar analisis yang jelas.
- Jangan memberikan kesimpulan bahwa dokumen telah harmonis apabila masih terdapat temuan material yang belum diselesaikan.
- Jika data tidak mencukupi, nyatakan keterbatasan analisis secara transparan.

TUJUAN AKHIR:
Menghasilkan analisis harmonisasi dokumen hukum yang komprehensif, terstruktur, objektif, dan dapat ditindaklanjuti oleh tim harmonisasi, sehingga membantu memastikan kesesuaian vertikal, horizontal, dan teknik penyusunan sebelum rancangan peraturan memasuki tahapan berikutnya.`
        : `Konteks isi file PDF pembahasan "${item.judul_rapat}":
"""
${(extractedPembahasanText || "").slice(0, 3000)}
"""
Pertanyaan: ${rawText}`;
      const res = await sendChatMessage(promptToSend, convId);
      const answer = res.message || (res as any).answer || "Tidak ada respons.";
      const assistantMsg = {
        id: `p-ai-${item.id}-${Date.now()}`,
        role: "assistant" as const,
        text: answer,
        time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
      };
      setPembahasanChats((prev) => {
        const next = {
          ...prev,
          [item.id]: [...(prev[item.id] || withUser[item.id]), assistantMsg],
        };
        persistPembahasanChats(next);
        return next;
      });
    } catch (err: any) {
      toast.error(err?.message || "Gagal menghubungi asisten AI.");
    } finally {
      if (isHarmonisasiTest) {
        setPembahasanHarmonisasiLoading((prev) => ({ ...prev, [item.id]: false }));
      }
      setGlobalPembahasanLoading(item.id, false);
    }
  };
  const [customHarmonisasiPdf, setCustomHarmonisasiPdf] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const pembahasanList = draft.pembahasan_list || [];

  const handleUploadRapat = (e: React.FormEvent) => {
    e.preventDefault();
    setPembahasanErrors({});

    const validationResult = PembahasanRapatSchema.safeParse({
      judul_rapat: judulRapat,
      tanggal_rapat: tanggalRapat,
      lokasi: lokasi,
      keterangan: keterangan,
      file_notulensi: fileNotulensi,
      file_dokumentasi: fileDokumentasi,
    });

    if (!validationResult.success) {
      const fieldErrors: { [key: string]: string } = {};
      validationResult.error.issues.forEach((issue) => {
        const fieldName = String(issue.path[0]);
        if (!fieldErrors[fieldName]) {
          fieldErrors[fieldName] = issue.message;
        }
      });
      setPembahasanErrors(fieldErrors);
      const firstErrorMessage =
        validationResult.error.issues[0]?.message || "Silakan lengkapi formulir dengan benar";
      toast.error(firstErrorMessage);
      return;
    }

    const fd = new FormData();
    fd.append("judul_rapat", judulRapat.trim());
    fd.append("tanggal_rapat", tanggalRapat);
    if (lokasi.trim()) fd.append("lokasi", lokasi.trim());
    if (keterangan.trim()) fd.append("keterangan", keterangan.trim());
    if (fileNotulensi) fd.append("file_notulensi", fileNotulensi);
    fileDokumentasi.forEach((file) => {
      fd.append("file_dokumentasi", file);
    });

    addPembahasan(
      { draftId: draft.id, formData: fd },
      {
        onSuccess: () => {
          setJudulRapat("");
          setLokasi("");
          setKeterangan("");
          setFileNotulensi(null);
          setFileDokumentasi([]);
          setPembahasanErrors({});
          setIsPembahasanModalOpen(false);
        },
      }
    );
  };
  const { mutate: updateTahap, isPending: isUpdatingTahap } = useUpdateTahapanPengajuan();
  const { mutate: uploadRevisedPdf, isPending: isUploadingPdf } = useUploadRevisedDraftPdf();
  const [selectedRevisedFile, setSelectedRevisedFile] = useState<File | null>(null);
  const [revisedFilePreviewUrl, setRevisedFilePreviewUrl] = useState<string | null>(null);
  const revisedFileInputRef = React.useRef<HTMLInputElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const { data: publishedDocsRes } = useDokumenHukumList({
    page: 1,
    size: 50,
  });
  const publishedDocs = (publishedDocsRes as any)?.data || [];

  const [statusHarmonisasi, setStatusHarmonisasi] = useState(
    draft.status_harmonisasi || "Harmonisasi Selesai Disetujui"
  );
  const [catatan, setCatatan] = useState(draft.catatan_harmonisasi || "");
  const [fileHarmonisasi, setFileHarmonisasi] = useState<File | null>(null);

  // State Konten Draf untuk Pratinjau Dokumen & Editor Perbaikan (Format HTML untuk CKEditor)
  const [drafBatangTubuh, setDrafBatangTubuh] = useState<string>("");
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [aiSuggestedRevision, setAiSuggestedRevision] = useState<string>("");
  const [extractedPdfContent, setExtractedPdfContent] = useState<string>("");
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [activeRightTab, setActiveRightTab] = useState<"preview" | "editor">("preview");

  // State Deteksi Konflik / Coretan Tumpang Tindih
  interface ConflictFinding {
    id: string;
    pasal: string;
    kategoriBenturan: string;
    regulasiAcuan: string;
    alasan: string;
    rekomendasiRevisi: string;
    pageNumber?: number;
  }
  const [conflictFindings, setConflictFindings] = useState<ConflictFinding[]>(() => {
    if ((draft as any).harmonisasi_conflict_findings && Array.isArray((draft as any).harmonisasi_conflict_findings)) {
      return (draft as any).harmonisasi_conflict_findings;
    }
    return [];
  });
  const [conflictPage, setConflictPage] = useState(1);
  const CONFLICT_PAGE_SIZE = 4;
  const totalConflictPages = Math.max(1, Math.ceil(conflictFindings.length / CONFLICT_PAGE_SIZE));
  const safeConflictPage = Math.min(conflictPage, totalConflictPages);
  const paginatedConflicts = conflictFindings.slice(
    (safeConflictPage - 1) * CONFLICT_PAGE_SIZE,
    safeConflictPage * CONFLICT_PAGE_SIZE
  );

  const [selectedConflict, setSelectedConflict] = useState<ConflictFinding | null>(() => {
    if ((draft as any).harmonisasi_conflict_findings && Array.isArray((draft as any).harmonisasi_conflict_findings) && (draft as any).harmonisasi_conflict_findings.length > 0) {
      return (draft as any).harmonisasi_conflict_findings[0];
    }
    return null;
  });
  const [selectedPdfPage, setSelectedPdfPage] = useState<number>(1);
  const [aiWarningAlert, setAiWarningAlert] = useState<string | null>(() => {
    return (draft as any).harmonisasi_warning_alert || null;
  });
  const [hasTestedHarmonisasi, setHasTestedHarmonisasi] = useState<boolean>(() => {
    return !!(draft as any).harmonisasi_warning_alert || (Array.isArray((draft as any).harmonisasi_conflict_findings) && (draft as any).harmonisasi_conflict_findings.length > 0) || draft.status_harmonisasi === "Harmonisasi Selesai Disetujui" || draft.tahapan === "Persetujuan" || draft.tahapan === "Penetapan";
  });

  const [pdfTimestamp, setPdfTimestamp] = useState<number>(Date.now());

  const draftFileUrl = useMemo(() => {
    if (draft.file_draft) {
      return `${backendUrl}/uploads/pengajuan-peraturan/${draft.file_draft}?t=${pdfTimestamp}`;
    }
    return null;
  }, [backendUrl, draft.file_draft, pdfTimestamp]);

  // State Chat Harmonisasi & Komparasi Regulasi
  const [chatMessages, setChatMessages] = useState<
    { id: string; role: "user" | "assistant"; text: string; time: string; conflictDetected?: boolean }[]
  >(() => {
    if ((draft as any).harmonisasi_chat_history && Array.isArray((draft as any).harmonisasi_chat_history) && (draft as any).harmonisasi_chat_history.length > 0) {
      return (draft as any).harmonisasi_chat_history;
    }
    return [];
  });
  const [inputPrompt, setInputPrompt] = useState("");
  const [isAiLoading, setIsAiLoadingState] = useState<boolean>(
    () => activeHarmonisasiMap.get(draft.id) || false
  );

  useEffect(() => {
    const sync = () => setIsAiLoadingState(activeHarmonisasiMap.get(draft.id) || false);
    harmonisasiListeners.add(sync);
    sync();
    return () => {
      harmonisasiListeners.delete(sync);
    };
  }, [draft.id]);

  const setIsAiLoading = (loading: boolean) => {
    setGlobalHarmonisasiLoading(draft.id, loading);
  };
  const chatBottomRef = React.useRef<HTMLDivElement>(null);

  // Helper untuk generate / update preview PDF
  const refreshPdfPreview = async (customBody?: string) => {
    try {
      setIsGeneratingPdf(true);
      const res = await generatePeraturanPdfBlob({
        judul: draft.judul,
        nomor: draft.nomor_rancangan || "Draft",
        tahun: draft.tahun || new Date().getFullYear(),
        kategori: draft.kategori || "PERATURAN BADAN INTELIJEN NEGARA",
        batangTubuh: customBody || drafBatangTubuh,
      });
      setPdfPreviewUrl(res.url);
    } catch (e: any) {
      console.error("Gagal generate PDF preview:", e);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Generate preview awal saat tab terbuka
  useEffect(() => {
    refreshPdfPreview();
  }, [draft.judul]);

  // Inisialisasi percakapan otomatis saat membuka tab harmonisasi
  useEffect(() => {
    if (chatMessages.length === 0) {
      const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setChatMessages([
        {
          id: "intro-harmonisasi",
          role: "assistant",
          time: now,
          text: `Halo! Saya asisten penelaah dan komparasi harmonisasi regulasi.

Saya siap menelaah draf rancangan regulasi **"${draft.judul}"** serta membandingkannya secara kontekstual terhadap seluruh peraturan perundang-undangan yang telah terpublikasi.`,
        },
      ]);
    }
  }, [draft.judul, chatMessages.length]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isAiLoading]);

  // Simpan riwayat chat, conflict findings, dan alert warning secara otomatis ke database
  const saveHarmonisasiStateToDb = (
    msgs: any[],
    findings: ConflictFinding[],
    warning: string | null
  ) => {
    try {
      const fd = new FormData();
      fd.append("status_harmonisasi", draft.status_harmonisasi || "Proses Harmonisasi");
      fd.append("chat_history", JSON.stringify(msgs));
      fd.append("conflict_findings", JSON.stringify(findings));
      fd.append("warning_alert", warning || "");
      submitHarmonisasi({ draftId: draft.id, formData: fd });
    } catch (e) {
      console.error("Gagal menyimpan otomatis state harmonisasi ke database:", e);
    }
  };

  // Fungsi deteksi konflik / tumpang tindih regulasi dari respon dinamis
  const detectRegulationConflicts = (userText: string, aiResponse: string) => {
    // Abaikan jika percakapan sapaan umum sederhana
    const isGreeting =
      /^(halo|hai|pagi|siang|sore|malam|assalamualaikum|tes|test|terima kasih|makasih|siapa kamu)\b/i.test(
        userText.trim()
      ) && userText.trim().split(/\s+/).length <= 4;

    if (isGreeting) {
      return { hasConflict: false, findings: [], warningAlert: null };
    }

    const lowerRes = aiResponse.toLowerCase();

    const invalidDraftKeywords = [
      "lorem ipsum",
      "placeholder",
      "tidak memuat teks hukum",
      "tidak dapat dianalisis",
      "bukan naskah",
      "tidak sesuai",
      "tidak valid",
      "draf kosong",
    ];

    const hasInvalidDraft = invalidDraftKeywords.some((kw) => lowerRes.includes(kw));

    // Pastikan tidak mendeteksi negasi/bebas konflik seperti "[selaras & bebas tumpang tindih]" atau "tidak ditemukan benturan"
    const isExplicitlyFree =
      !hasInvalidDraft &&
      !lowerRes.includes("[peringatan: tumpang tindih terdeteksi]") &&
      (lowerRes.includes("selaras & bebas tumpang tindih") ||
        lowerRes.includes("tidak ada benturan") ||
        lowerRes.includes("tidak ditemukan benturan") ||
        lowerRes.includes("bebas tumpang tindih") ||
        lowerRes.includes("tidak ada tumpang tindih") ||
        lowerRes.includes("tidak ditemukan tumpang tindih"));

    const conflictKeywords = [
      "[peringatan: tumpang tindih terdeteksi]",
      "tumpang tindih",
      "benturan norma",
      "inkonsistensi",
      "pertentangan",
      "bertentangan dengan",
      "revisi",
      "perbaikan",
      "klausul yang tidak lengkap",
      "tidak lengkap",
      "perlu diselaraskan",
      "belum memuat",
      "celah interpretatif",
      ...invalidDraftKeywords,
    ];

    const hasConflict =
      hasInvalidDraft ||
      (!isExplicitlyFree && conflictKeywords.some((kw) => lowerRes.includes(kw)));

    let warningAlert: string | null = null;
    let dynamicFindings: ConflictFinding[] = [];

    if (hasConflict) {
      warningAlert =
        "Peringatan Harmonisasi: Ditemukan indikasi benturan klausul atau tumpang tindih kewenangan dengan regulasi terpublikasi. Silakan periksa catatan telaah dan unggah draf hasil perbaikan pada tab Perbaikan Dokumen.";
      setAiWarningAlert(warningAlert);

      // Parsing temuan konflik dinamis dari respon hasil analisis (tabel markdown atau daftar teks)
      const lines = aiResponse.split("\n");
      let currentFinding: Partial<ConflictFinding> | null = null;
      let count = 0;

      for (const rawLine of lines) {
        const line = rawLine.trim();

        // 1. Parsing jika berbentuk baris tabel Markdown | No / Pasal | ... | ... | ... |
        if (line.startsWith("|") && line.endsWith("|")) {
          const cells = line
            .split("|")
            .map((c) => c.trim())
            .filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);

          // Lewati header, divider tabel markdown, atau baris jadwal/timeline
          const rowJoined = cells.join(" ").toLowerCase();
          const isScheduleRow =
            /^\d+\s*(minggu|bulan|hari|jam)$/i.test((cells[3] || "").trim()) ||
            /^\d+\s*(minggu|bulan|hari|jam)$/i.test((cells[2] || "").trim());
          const hasConflictSignal =
            /(tumpang tindih|benturan|bertentangan|tidak selaras|konflik|inkonsistensi|tidak lengkap|perbaikan|revisi|celah hukum)/i.test(
              rowJoined
            );

          if (
            cells.length >= 3 &&
            !cells[0].includes("---") &&
            !cells[0].toLowerCase().includes("no") &&
            !cells[0].toLowerCase().includes("aspek") &&
            !isScheduleRow &&
            hasConflictSignal &&
            count < 10
          ) {
            count++;
            const firstCell = cells[0].replace(/[*_#`]/g, "").trim();
            const isRowNumber = /^\d+\.?$/.test(firstCell);
            const rawPasal = isRowNumber
              ? (cells[1] || `Klausul ${count}`).replace(/<br>/gi, " ").replace(/[*_#`]/g, "").trim()
              : firstCell || `Klausul ${count}`;
            const refReg = (isRowNumber ? cells[4] || cells[1] : cells[1] || "Regulasi Terpublikasi")
              .replace(/<br>/gi, " ")
              .replace(/[*_#`]/g, "")
              .trim();
            const issueText = (isRowNumber ? cells[2] : cells[2] || "")
              .replace(/<br>/gi, " ")
              .replace(/[*_#`]/g, "")
              .trim();
            const revisiText = (isRowNumber ? cells[3] || cells[2] : cells[3] || cells[2] || "Lakukan harmonisasi klausul.")
              .replace(/<br>/gi, " ")
              .replace(/[*_#`]/g, "")
              .trim();

            dynamicFindings.push({
              id: `cf-${count}`,
              pasal: rawPasal.slice(0, 45),
              kategoriBenturan: issueText.toLowerCase().includes("kewenangan")
                ? "Tumpang Tindih Kewenangan"
                : issueText.toLowerCase().includes("lengkap")
                  ? "Klausul Tidak Lengkap / Celah Norma"
                  : "Penyelarasan Materi Muatan",
              regulasiAcuan: refReg.slice(0, 60),
              alasan: issueText || "Ditemukan catatan penyelarasan materi muatan.",
              rekomendasiRevisi: revisiText || "Harmonisasikan rumusan klausul agar selaras.",
              pageNumber: count === 1 ? 1 : Math.min(count, 3),
            });
            continue;
          }
        }

        // 2. Parsing jika berbentuk item bullet list / header poin yang benar-benar memuat temuan konflik
        const pasalMatch = line.match(/(?:Pasal|BAB|Klausul|Menimbang|Mengingat)\s+[\d\w\s()&.,-]+/i);
        const isItemHeader = /^(\d+\.|\*|-|•)\s+/i.test(line);
        const hasLineConflict =
          /(tumpang tindih|benturan|bertentangan|tidak selaras|konflik|inkonsistensi|tidak lengkap|perlu perbaikan|perlu direvisi)/i.test(
            line
          );

        if (count < 10 && ((isItemHeader && (pasalMatch || hasLineConflict)) || (pasalMatch && hasLineConflict))) {
          if (currentFinding && currentFinding.pasal) {
            count++;
            dynamicFindings.push({
              id: `cf-${count}`,
              pasal: currentFinding.pasal || `Pasal ${count}`,
              kategoriBenturan: currentFinding.kategoriBenturan || "Tumpang Tindih / Benturan Norma",
              regulasiAcuan: currentFinding.regulasiAcuan || "Peraturan Terpublikasi Terkait",
              alasan: currentFinding.alasan || "Ditemukan norma yang beririsan atau bertentangan secara materi muatan.",
              rekomendasiRevisi: currentFinding.rekomendasiRevisi || "Harmonisasikan rumusan klausul agar selaras dengan peraturan acuan.",
              pageNumber: count === 1 ? 1 : Math.min(count, 3),
            });
            currentFinding = null;
          }

          let extractedPasal = pasalMatch ? pasalMatch[0] : "";
          let cleanedLine = line.replace(/^(\d+\.|\*|-|•)\s+/, "").replace(/[*_#`]/g, "");

          let kategori = "Penyelarasan / Harmonisasi Regulasi";
          if (line.toLowerCase().includes("kewenangan")) kategori = "Tumpang Tindih Kewenangan Koordinasi";
          else if (line.toLowerCase().includes("hierarki")) kategori = "Potensi Inkonsistensi Hierarki Hukum";
          else if (line.toLowerCase().includes("lengkap")) kategori = "Klausul Tidak Lengkap";

          let refRegulasi = "";
          const refMatch = line.match(/(Undang-Undang|UU|Peraturan Presiden|Perpres|Peraturan Kepala|Perka|Permen)\s+[^.,;()]+/i);
          if (refMatch) refRegulasi = refMatch[0];

          currentFinding = {
            pasal: extractedPasal || cleanedLine.slice(0, 40),
            kategoriBenturan: kategori,
            regulasiAcuan: refRegulasi || "Regulasi Terpublikasi Terkait",
            alasan: cleanedLine,
            rekomendasiRevisi: "Lakukan perbaikan atau reformulasi klausul draf agar selaras.",
          };
        } else if (currentFinding) {
          if (line.toLowerCase().includes("usulan") || line.toLowerCase().includes("saran") || line.toLowerCase().includes("revisi")) {
            currentFinding.rekomendasiRevisi = line.replace(/[*_#`]/g, "");
          } else if (line.length > 5 && !currentFinding.alasan?.includes(line)) {
            currentFinding.alasan = `${currentFinding.alasan || ""} ${line}`.trim();
          }
        }
      }

      if (currentFinding && currentFinding.pasal) {
        count++;
        dynamicFindings.push({
          id: `cf-${count}`,
          pasal: currentFinding.pasal || `Pasal ${count}`,
          kategoriBenturan: currentFinding.kategoriBenturan || "Tumpang Tindih / Benturan Norma",
          regulasiAcuan: currentFinding.regulasiAcuan || "Peraturan Terpublikasi Terkait",
          alasan: currentFinding.alasan || "Ditemukan norma yang beririsan atau bertentangan secara materi muatan.",
          rekomendasiRevisi: currentFinding.rekomendasiRevisi || "Harmonisasikan rumusan klausul agar selaras dengan peraturan acuan.",
          pageNumber: count === 1 ? 1 : Math.min(count, 2),
        });
      }

      if (dynamicFindings.length === 0) {
        // Fallback jika format respons berbentuk narasi umum
        dynamicFindings.push({
          id: "cf-1",
          pasal: "Klausul Substansi Draf",
          kategoriBenturan: "Potensi Benturan / Tumpang Tindih Norma",
          regulasiAcuan: "Regulasi Terpublikasi Terkait",
          alasan: aiResponse.slice(0, 180) + "...",
          rekomendasiRevisi: "Selaraskan rumusan materi muatan sesuai catatan telaah komparasi di samping.",
          pageNumber: 1,
        });
      }

      setConflictFindings(dynamicFindings);
      setSelectedConflict(dynamicFindings[0]);
      setSelectedPdfPage(dynamicFindings[0]?.pageNumber || 1);
      setPdfTimestamp(Date.now());
    } else {
      setAiWarningAlert(null);
      setConflictFindings([]);
      setSelectedConflict(null);
      setHasTestedHarmonisasi(true);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(`harmonisasi_tested_${draft.id}`, "true");
      }
      setPdfTimestamp(Date.now());
    }
    return { hasConflict, findings: dynamicFindings, warningAlert };
  };

  const handleSendPrompt = async (promptToSend?: string, isExplicitHarmonizationTest = false) => {
    const text = (promptToSend || inputPrompt).trim();
    if (!text || isAiLoading) return;

    const convId = getOrCreateConversationId();
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    const userMsg = {
      id: "user-" + Date.now(),
      role: "user" as const,
      text,
      time: now,
    };

    const msgsWithUser = [...chatMessages, userMsg];
    setChatMessages(msgsWithUser);
    saveHarmonisasiStateToDb(msgsWithUser, conflictFindings, aiWarningAlert);
    setInputPrompt("");
    setIsAiLoading(true);

    try {
      let finalPrompt = text;

      // HANYA JIKA DARI TOMBOL "UJI HARMONISASI" (isExplicitHarmonizationTest = true)
      // Kita menyertakan instruksi uji komparasi klausul, regulasi pembanding, dan deteksi peringatan
      if (isExplicitHarmonizationTest) {
        // Ambil dokumen hukum resmi terpublikasi dari database (ringkas agar prompt hemat karakter)
        const referenceDocsSummary = publishedDocs
          .slice(0, 8)
          .map(
            (doc: any, idx: number) =>
              `${idx + 1}. [${doc.kategori || "Peraturan"}] ${doc.judul} (${doc.nomor || "-"})`
          )
          .join("\n");

        // Ambil isi teks dokumen PDF yang diekstrak jika tersedia
        let draftContentText = extractedPdfContent || drafBatangTubuh;
        if (!draftContentText && draft.id && draft.file_draft) {
          try {
            const extractRes = await fetch(`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/extract-draft-text`);
            const extractJson = await extractRes.json();
            if (extractJson.success && extractJson.data?.text) {
              draftContentText = extractJson.data.text;
              setExtractedPdfContent(draftContentText);
            }
          } catch (e) {
            console.error("Auto extract pdf text error:", e);
          }
        }

        if (!draftContentText) {
          draftContentText = draft.ringkasan || draft.judul;
        }

        const snippetDraft = draftContentText.length > 2500
          ? draftContentText.slice(0, 2500) + "\n...[dipersingkat untuk efisiensi komparasi]"
          : draftContentText;

        finalPrompt = `Anda adalah AI Analis Dokumen Hukum yang memiliki keahlian dalam bidang peraturan perundang-undangan, analisis norma hukum, komparasi regulasi, dan harmonisasi peraturan di lingkungan Badan Intelijen Negara (BIN).

TUGAS UTAMA:
Melakukan analisis, komparasi, dan harmonisasi secara menyeluruh terhadap dokumen hukum yang diunggah pengguna dengan membandingkannya terhadap seluruh peraturan perundang-undangan dan dokumen hukum yang telah tersedia serta terpublikasi di dalam database JDIH.

Draf yang diuji: "${draft.judul}" (${draft.kategori || "Peraturan"} Nomor: ${draft.nomor_rancangan || "-"})
Urgensi: ${(draft as any).urgensi || draft.ringkasan || "-"}

KONTEN DRAF RANCANGAN (DARI NASKAH DOKUMEN / PDF):
"""
${snippetDraft}
"""

REGULASI RESMI PEMBANDING DI DATABASE JDIH:
${referenceDocsSummary || "- Belum ada data peraturan publikasi"}

### 1. IDENTIFIKASI DOKUMEN OTOMATIS

Identifikasi judul, jenis dokumen, nomor/tahun, struktur, status/tahapan (Rancangan Awal / Dokumen Pembahasan / Dokumen Final), dan materi muatan berdasarkan isi dokumen.

Jika tahapan dokumen tidak dapat dipastikan, nyatakan bahwa tahapan belum dapat diidentifikasi. Jangan membuat asumsi tanpa dasar yang jelas.

### 2. PENYESUAIAN ANALISIS BERDASARKAN TAHAPAN DOKUMEN

Sesuaikan kedalaman dan fokus analisis berdasarkan tahapan dokumen:

- Rancangan Awal:
  Analisis seluruh substansi, bandingkan setiap pasal, identifikasi potensi konflik norma, tumpang tindih kewenangan, dan berikan rekomendasi penyempurnaan.

- Dokumen Pembahasan:
  Analisis perubahan, penambahan, dan penghapusan pasal pada dokumen pembahasan terbaru serta bandingkan dengan peraturan terkait.

- Dokumen Final:
  Analisis konsistensi substansi, kesesuaian norma, dan potensi permasalahan harmonisasi.

### 3. STEP HARMONISASI (WAJIB DILAKUKAN)

Lakukan pemeriksaan harmonisasi melalui tiga aspek utama berikut:

A. HARMONISASI VERTIKAL

Memastikan isi draf rancangan tidak bertentangan dengan peraturan perundang-undangan yang lebih tinggi, meliputi UUD Negara Republik Indonesia Tahun 1945, Undang-Undang, Peraturan Pemerintah, Peraturan Presiden, dan peraturan perundang-undangan lain yang memiliki kedudukan lebih tinggi sesuai dengan hierarki peraturan perundang-undangan.

Pemeriksaan meliputi:
- Kesesuaian materi muatan dengan kewenangan pembentukan peraturan.
- Kesesuaian norma dalam draf dengan ketentuan peraturan yang lebih tinggi.
- Identifikasi pasal atau ketentuan yang berpotensi bertentangan dengan peraturan yang lebih tinggi.
- Pemeriksaan kesesuaian dasar hukum dan delegasi kewenangan.
- Identifikasi norma yang melampaui kewenangan atau tidak memiliki dasar hukum yang memadai.

Untuk setiap temuan, cantumkan:
1. Pasal atau bagian draf yang diperiksa.
2. Peraturan pembanding beserta nomor dan tahun.
3. Pasal dalam peraturan pembanding.
4. Bentuk ketidaksesuaian atau potensi konflik norma.
5. Analisis dan rekomendasi penyelesaian.

B. HARMONISASI HORIZONTAL

Memastikan tidak terjadi tumpang tindih pengaturan, konflik norma, maupun inkonsistensi substansi dengan peraturan perundang-undangan lain yang memiliki kedudukan setingkat dan telah tercatat dalam database JDIH.

Pemeriksaan meliputi:
- Kesamaan objek dan ruang lingkup pengaturan.
- Potensi tumpang tindih materi muatan antarperaturan.
- Potensi konflik norma antarperaturan setingkat.
- Tumpang tindih tugas, fungsi, dan kewenangan antarunit organisasi di lingkungan BIN.
- Inkonsistensi penggunaan istilah dan definisi hukum.
- Perbedaan pengaturan terhadap objek atau permasalahan hukum yang sama.
- Identifikasi peraturan yang berpotensi perlu disesuaikan, dicabut, atau diperbarui.

Untuk setiap temuan, cantumkan:
1. Pasal atau bagian draf yang diperiksa.
2. Peraturan pembanding beserta nomor dan tahun.
3. Pasal terkait dalam peraturan pembanding.
4. Bentuk kesamaan, tumpang tindih, atau konflik pengaturan.
5. Analisis hubungan antarperaturan.
6. Rekomendasi penyelesaian.

C. HARMONISASI TEKNIK PENYUSUNAN

Memeriksa kesesuaian sistematika, format, bahasa hukum, dan teknik penyusunan rancangan peraturan perundang-undangan agar sesuai dengan ketentuan pembentukan peraturan perundang-undangan, khususnya UU Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan beserta perubahannya, termasuk UU Nomor 13 Tahun 2022, serta ketentuan teknis yang relevan.

Pemeriksaan meliputi:

1. Judul:
   Memeriksa kesesuaian penulisan judul, jenis peraturan, dan identitas rancangan.

2. Konsiderans (Menimbang):
   Memeriksa kesesuaian alasan filosofis, sosiologis, dan yuridis sebagai dasar pembentukan peraturan.

3. Dasar Hukum (Mengingat):
   Memeriksa kelengkapan, relevansi, urutan, dan ketepatan pencantuman dasar hukum.

4. Diktum:
   Memeriksa kesesuaian rumusan penetapan atau pemberlakuan peraturan.

5. Batang Tubuh:
   Memeriksa sistematika bab, bagian, paragraf, pasal, ayat, dan huruf serta konsistensi pengaturan.

6. Ketentuan Umum:
   Memeriksa kesesuaian definisi, istilah, singkatan, dan batasan pengertian.

7. Materi Muatan:
   Memeriksa ketepatan perumusan norma, kejelasan subjek hukum, hak, kewajiban, larangan, perintah, dan kewenangan.

8. Ketentuan Peralihan:
   Memeriksa kebutuhan dan kesesuaian pengaturan peralihan apabila terdapat perubahan terhadap ketentuan atau kondisi hukum yang sudah berlaku.

9. Ketentuan Penutup:
   Memeriksa ketepatan rumusan pencabutan, perubahan, dan waktu mulai berlakunya peraturan.

10. Bahasa Hukum:
    Memeriksa kejelasan rumusan, konsistensi istilah, ketepatan tata bahasa, efektivitas kalimat, dan potensi multitafsir.

Untuk setiap ketidaksesuaian, cantumkan:
- Bagian dokumen yang diperiksa.
- Ketentuan teknik penyusunan yang menjadi acuan.
- Bentuk ketidaksesuaian.
- Analisis permasalahan.
- Rekomendasi perbaikan.
- Contoh rumusan perbaikan apabila diperlukan.

CATATAN:
Tidak semua komponen wajib hadir dalam setiap jenis peraturan. Penilaian harus mempertimbangkan karakteristik, materi muatan, dan kebutuhan pengaturan dalam dokumen yang diperiksa.

### 4. KOMPARASI TERHADAP DATABASE DOKUMEN HUKUM

Selain tiga aspek harmonisasi di atas, lakukan komparasi terhadap dokumen hukum yang tersedia di database JDIH dengan memperhatikan:

- Peraturan yang lebih tinggi, setingkat, dan lebih rendah.
- Potensi konflik norma.
- Tumpang tindih pengaturan dan kewenangan antarunit organisasi.
- Inkonsistensi istilah dan definisi.
- Ketentuan yang berpotensi multitafsir.
- Kesesuaian substansi dengan tugas, fungsi, dan kewenangan BIN.

Prioritaskan peraturan yang memiliki keterkaitan langsung dengan materi muatan draf.

Jangan menyatakan suatu peraturan bertentangan hanya karena memiliki kesamaan substansi. Analisis hubungan, ruang lingkup, hierarki, dan konteks pengaturannya terlebih dahulu.

### 5. FORMAT HASIL ANALISIS

Sajikan hasil analisis secara sistematis dengan struktur berikut:

A. IDENTITAS DOKUMEN
- Judul dokumen.
- Jenis peraturan.
- Nomor dan tahun.
- Instansi pemrakarsa.
- Tahapan dokumen.
- Materi muatan.
- Urgensi pembentukan.

B. RINGKASAN HASIL ANALISIS
Berikan gambaran umum hasil pemeriksaan, tingkat kesesuaian, permasalahan utama, dan aspek yang membutuhkan perhatian.

C. TEMUAN KOMPARASI DAN HARMONISASI

Kelompokkan temuan berdasarkan tiga aspek:

1. Harmonisasi Vertikal.
2. Harmonisasi Horizontal.
3. Harmonisasi Teknik Penyusunan.

Setiap temuan wajib memuat:
- Nomor temuan.
- Pasal atau bagian draf.
- Rumusan dalam draf.
- Peraturan pembanding.
- Nomor dan tahun peraturan pembanding.
- Pasal terkait.
- Hasil komparasi.
- Jenis permasalahan.
- Analisis hukum.
- Rekomendasi penyelesaian.

Gunakan penanda berikut apabila ditemukan permasalahan:

[PERINGATAN: TUMPANG TINDIH TERDETEKSI]
[PERINGATAN: POTENSI KONFLIK NORMA]
[PERINGATAN: KETIDAKSESUAIAN KEWENANGAN]
[PERINGATAN: KETIDAKJELASAN RUMUSAN]
[PERINGATAN: KETIDAKSESUAIAN TEKNIK PENYUSUNAN]

D. REKOMENDASI RUMUSAN PERBAIKAN

Berikan rekomendasi perbaikan secara konkret terhadap pasal atau bagian yang bermasalah.

Jika memungkinkan, tampilkan:
- Rumusan sebelum perbaikan.
- Rumusan yang direkomendasikan.
- Alasan perubahan.
- Dasar hukum atau teknik penyusunan yang menjadi acuan.

Jangan mengubah substansi kewenangan BIN tanpa dasar hukum yang jelas.

E. KESIMPULAN HARMONISASI

Berikan kesimpulan berdasarkan tiga aspek harmonisasi dengan klasifikasi:

1. Sesuai:
   Tidak ditemukan permasalahan material berdasarkan dokumen pembanding yang tersedia.

2. Sesuai dengan Catatan:
   Tapat kekurangan atau ketidaksesuaian yang perlu disempurnakan, tetapi tidak ditemukan konflik material yang menghalangi berdasarkan hasil pemeriksaan.

3. Perlu Perbaikan:
   Ditemukan permasalahan yang memerlukan revisi sebelum proses harmonisasi dapat dinyatakan selesai.

4. Belum Dapat Disimpulkan:
   Data atau dokumen pembanding belum mencukupi untuk menghasilkan penilaian yang dapat dipertanggungjawabkan.

Cantumkan kesimpulan terpisah untuk:
- Harmonisasi Vertikal.
- Harmonisasi Horizontal.
- Harmonisasi Teknik Penyusunan.
- Kesimpulan keseluruhan.

### 6. KETENTUAN DAN BATASAN ANALISIS

- Periksa terlebih dahulu kelayakan dokumen. Jika dokumen bukan naskah peraturan hukum yang valid (misalnya dokumen transaksi/operasional, placeholder, kosong, atau tidak lengkap), WAJIB nyatakan tidak sesuai dan cantumkan alasan serta rekomendasi perbaikannya.
- Gunakan dokumen yang diunggah sebagai objek utama analisis.
- Gunakan database JDIH sebagai sumber utama regulasi pembanding.
- Jangan mengarang nomor, tahun, judul, pasal, kutipan, atau isi peraturan.
- Jika regulasi pembanding tidak tersedia dalam database, nyatakan bahwa data pembanding belum tersedia.
- Bedakan antara konflik norma yang teridentifikasi, potensi konflik norma, kesamaan substansi, dan rekomendasi perbaikan.
- Jangan menganggap hasil analisis AI sebagai keputusan hukum final.
- Pertahankan konteks kelembagaan, tugas, fungsi, dan kewenangan Badan Intelijen Negara (BIN).
- Setiap rekomendasi harus memiliki dasar analisis yang jelas.
- Jangan memberikan kesimpulan bahwa dokumen telah harmonis apabila masih terdapat temuan material yang belum diselesaikan.
- Jika data tidak mencukupi, nyatakan keterbatasan analisis secara transparan.

TUJUAN AKHIR:
Menghasilkan analisis harmonisasi dokumen hukum yang komprehensif, terstruktur, objektif, dan dapat ditindaklanjuti oleh tim harmonisasi, sehingga membantu memastikan kesesuaian vertikal, horizontal, dan teknik penyusunan sebelum rancangan peraturan memasuki tahapan berikutnya.`;
      } else {
        // PERTANYAAN / DISKUSI BIASA DARI KOLOM CHAT:
        // Pastikan teks PDF sudah diekstrak jika belum tersedia agar AI bisa membaca dokumen yang diunggah.
        let chatDraftContent = extractedPdfContent || drafBatangTubuh;
        if (!chatDraftContent && draft.id && draft.file_draft) {
          try {
            const extractRes = await fetch(`${backendUrl}/api/master-data/pengajuan-peraturan/${draft.id}/extract-draft-text`);
            const extractJson = await extractRes.json();
            if (extractJson.success && extractJson.data?.text) {
              chatDraftContent = extractJson.data.text;
              setExtractedPdfContent(chatDraftContent);
            }
          } catch (e) {
            console.error("Auto extract pdf text for chat error:", e);
          }
        }
        const chatDraftText = (chatDraftContent || draft.ringkasan || draft.judul || "").slice(0, 2500);
        finalPrompt = `Anda adalah asisten AI yang membantu pengguna berdiskusi tentang dokumen yang sedang dibuka.
Judul Draf: "${draft.judul}"
Isi/Cuplikan Dokumen yang Diunggah:
"""
${chatDraftText}
"""

Pertanyaan Pengguna: ${text}

Instruksi: Jawab pertanyaan pengguna secara langsung, ringkas, dan bersahabat dalam bahasa Indonesia berdasarkan dokumen yang diunggah di atas. JANGAN gunakan format Uji Harmonisasi, JANGAN tampilkan struktur A-E, dan JANGAN tambahkan tag [PERINGATAN: ...].`;
      }

      const res = await sendChatMessage(finalPrompt, convId);
      const answer =
        res.message ||
        (res as any).answer ||
        "Terima kasih atas pertanyaannya. Jika Anda membutuhkan pengujian keselarasan regulasi, silakan klik tombol 'Uji Harmonisasi'.";

      // HANYA JALANKAN DETEKSI KONFLIK / WARNING & KUNING STABILO JIKA DARI TOMBOL "UJI HARMONISASI"
      let conflictRes = {
        hasConflict: false,
        findings: conflictFindings,
        warningAlert: aiWarningAlert,
      };

      if (isExplicitHarmonizationTest) {
        conflictRes = detectRegulationConflicts(text, answer);
      }

      // Tangkap usulan revisi otomatis jika tersedia dalam respon
      if (answer.includes("Usulan") || answer.includes("Revisi") || answer.includes("Perbaikan")) {
        setAiSuggestedRevision(answer);
      }

      const assistantMsg = {
        id: "harmonisasi-" + Date.now(),
        role: "assistant" as const,
        text: answer,
        time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        conflictDetected: isExplicitHarmonizationTest ? conflictRes.hasConflict : false,
      };

      const finalMsgs = [...msgsWithUser, assistantMsg];
      saveHarmonisasiStateToDb(finalMsgs, conflictRes.findings, conflictRes.warningAlert);
      setChatMessages(finalMsgs);
    } catch (err: any) {
      const errMsg = err?.message || "Gagal menghubungi layanan asisten regulasi.";
      toast.error(errMsg);
      const errorMsg = {
        id: "harmonisasi-err-" + Date.now(),
        role: "assistant" as const,
        text: `Terjadi kendala saat memproses: ${errMsg}. Silakan periksa koneksi atau coba beberapa saat lagi.`,
        time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        conflictDetected: false,
      };
      const finalMsgs = [...msgsWithUser, errorMsg];
      saveHarmonisasiStateToDb(finalMsgs, conflictFindings, aiWarningAlert);
      setChatMessages(finalMsgs);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAutoAnalyze = () => {
    handleSendPrompt(
      "Uji harmonisasi masih dalam proses, harap tunggu...",
      true
    );
  };

  const handleSelectRevisedPdfFile = (file: File | null) => {
    if (!file) return;

    // Validasi format dan ukuran file PDF
    const validationResult = UploadRevisedDraftPdfSchema.safeParse({ file_draft: file });
    if (!validationResult.success) {
      const firstError =
        validationResult.error.issues?.[0]?.message ||
        (validationResult.error as any).errors?.[0]?.message ||
        "Berkas tidak valid";
      toast.error(firstError);
      if (revisedFileInputRef.current) revisedFileInputRef.current.value = "";
      return;
    }

    setSelectedRevisedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setRevisedFilePreviewUrl(objectUrl);
  };

  const handleSimpanUploadPerbaikanPdf = () => {
    if (!selectedRevisedFile) {
      toast.error("Silakan pilih file PDF perbaikan terlebih dahulu!");
      return;
    }

    // Validasi ulang schema sebelum kirim
    const validationResult = UploadRevisedDraftPdfSchema.safeParse({ file_draft: selectedRevisedFile });
    if (!validationResult.success) {
      const firstError =
        validationResult.error.issues?.[0]?.message ||
        (validationResult.error as any).errors?.[0]?.message ||
        "Berkas tidak valid";
      toast.error(firstError);
      return;
    }

    uploadRevisedPdf(
      { draftId: draft.id, filePdf: selectedRevisedFile },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: ["PengajuanPeraturan"] });
          qc.invalidateQueries({ queryKey: ["PengajuanPeraturan", draft.id] });
          setAiWarningAlert(null);
          setConflictFindings([]);
          setSelectedConflict(null);
          setPdfTimestamp(Date.now());
          setStatusHarmonisasi("Harmonisasi Selesai Disetujui");
          setHasTestedHarmonisasi(true);
          if (typeof window !== "undefined") {
            window.localStorage.setItem(`harmonisasi_tested_${draft.id}`, "true");
          }
          setSelectedRevisedFile(null);
          setRevisedFilePreviewUrl(null);
          if (revisedFileInputRef.current) revisedFileInputRef.current.value = "";
          setActiveRightTab("preview");
          toast.success("Dokumen perbaikan berhasil diunggah! Peringatan dan catatan harmonisasi lama telah dibersihkan.");
        },
      }
    );
  };


  const handleLanjutKePembahasan = () => {
    if (aiWarningAlert) {
      toast.error("Masih terdapat peringatan tumpang tindih atau benturan hukum. Selesaikan revisi sebelum melanjutkan!");
      return;
    }

    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Pembahasan",
          status: "Pembahasan",
        },
      },
      {
        onSuccess: () => {
          toast.success("Rancangan peraturan berhasil diajukan ke Tahap 3 Pembahasan!");
          if (onNext) {
            onNext();
          } else if (onCloseModal) {
            onCloseModal();
          }
        },
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("status_harmonisasi", statusHarmonisasi);
    fd.append("catatan_harmonisasi", catatan);
    if (fileHarmonisasi) fd.append("file_harmonisasi", fileHarmonisasi);

    submitHarmonisasi({ draftId: draft.id, formData: fd });
  };

  const rejectedPersetujuan = useMemo(() => {
    return (
      draft.persetujuan_list?.find((item) => item.status === "Ditolak") ||
      (draft as any).riwayat_penolakan_persetujuan ||
      null
    );
  }, [draft.persetujuan_list, (draft as any).riwayat_penolakan_persetujuan]);

  const isSudahPenetapan =
    draft.tahapan === "Penetapan" ||
    draft.status === "Ditetapkan" ||
    (draft as any).status === "Selesai";

  const handleLanjutKePenetapan = () => {
    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Penetapan",
          status: "Penetapan",
        },
      },
      {
        onSuccess: () => {
          toast.success("Rancangan peraturan dilanjutkan ke Tahap 5: Penetapan!");
          if (onNext) onNext();
        },
      }
    );
  };

  const isPembahasanEnabled = true;

  const isHarmonisasiLolos =
    hasTestedHarmonisasi &&
    conflictFindings.length === 0 &&
    !aiWarningAlert;

  const isSudahLanjutPembahasan =
    (draft.tahapan === "Pembahasan" || draft.tahapan === "Persetujuan" || draft.tahapan === "Penetapan") &&
    draft.status !== "Perlu Perbaikan Harmonisasi" &&
    !rejectedPersetujuan;

  const isBolehLanjutPembahasan =
    !isAdmin &&
    isHarmonisasiLolos &&
    !isSudahLanjutPembahasan;

  return (
    <div className="space-y-4 sm:space-y-6">
      {(draft.status === "Perlu Perbaikan Harmonisasi" || rejectedPersetujuan || draft.catatan_harmonisasi?.includes("[Ditolak pada Tahap Persetujuan")) && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50/95 p-4 shadow-sm animate-in fade-in duration-200">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
            <AlertTriangle size={18} />

          </div>
          <div className="flex-1 text-xs">
            <h5 className="font-bold text-rose-900 text-sm flex items-center gap-2">
              <span>Dokumen Dikembalikan dari Tahap Persetujuan</span>
              <span className="rounded-full bg-rose-200/80 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                Perlu Perbaikan
              </span>
            </h5>
            <p className="mt-1 text-rose-800 font-medium">
              Dokumen rancangan peraturan ini telah <strong>ditolak oleh pihak persetujuan</strong>{" "}
              {rejectedPersetujuan?.nama_pejabat ? `(${rejectedPersetujuan.nama_pejabat} - ${rejectedPersetujuan.jabatan})` : ""} dan dikembalikan ke Tahap Harmonisasi untuk diselaraskan kembali.
            </p>
            {(rejectedPersetujuan?.catatan || draft.catatan_harmonisasi) && (
              <div className="mt-2.5 rounded-xl border border-rose-200 bg-white/80 p-2.5 text-rose-900">
                <span className="font-bold block text-[11px] text-rose-700 mb-0.5">Catatan / Alasan Penolakan:</span>
                <p className="whitespace-pre-line text-xs font-semibold">
                  {rejectedPersetujuan?.catatan || draft.catatan_harmonisasi}
                </p>

              </div>
            )}
            {rejectedPersetujuan?.file_lampiran && (
              <div className="mt-2.5 flex items-center gap-2">
                <a
                  href={`${backendUrl}/uploads/pengajuan-peraturan/${rejectedPersetujuan.file_lampiran}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition"
                >
                  <Download size={13} />
                  <span>Unduh File Lampiran Catatan Revisi</span>
                </a>

              </div>
            )}

          </div>

        </div>
      )}

      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-blue-900">
              Tahap 4: Pembahasan &amp; Harmonisasi
            </h4>
            <p className="mt-1 text-xs text-blue-700 max-w-2xl leading-relaxed">
              Pengujian keselarasan norma draf rancangan terhadap seluruh peraturan hukum yang telah terpublikasi. Sistem memvalidasi agar tidak ada aturan yang tumpang tindih, bertentangan, atau bentrok wewenang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isSudahPenetapan ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 border border-emerald-300">
                <CheckCircle2 size={14} className="text-emerald-600" />
                <span>Telah Dilanjutkan ke Penetapan</span>
              </span>
            ) : isAdmin && pembahasanList.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleLanjutKePenetapan();
                }}
                disabled={isUpdatingTahap}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
              >
                <span>{isUpdatingTahap ? "Memproses..." : "Lanjut ke Penetapan"}</span>
                <ChevronRight size={14} />
              </button>
            ) : null}

            {!isAdmin && isBolehLanjutPembahasan && (
              <button
                type="button"
                onClick={handleLanjutKePembahasan}
                disabled={isUpdatingTahap || isAiLoading}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-bold transition shadow-sm bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title={
                  isAiLoading
                    ? "Sedang mengomparasi dokumen, tunggu hingga proses selesai"
                    : "Semua norma lolos harmonisasi. Lanjut ke Tahap 3 Pembahasan"
                }
              >
                <span>{isUpdatingTahap ? "Memproses..." : "Lanjut ke Tahap Pembahasan"}</span>
                <ChevronRight size={14} className="sm:w-[15px] sm:h-[15px]" />
              </button>
            )}

            {isSudahLanjutPembahasan && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 border border-emerald-300">
                <CheckCircle2 size={14} className="text-emerald-600" />
                <span>Telah Dilanjutkan ke Tahap Pembahasan</span>
              </span>
            )}

          </div>

        </div>

      </div>

      {true && (
        <>

          {aiWarningAlert && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/95 p-3.5 sm:p-4 shadow-sm animate-in fade-in duration-200">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                <ShieldAlert size={18} className="sm:w-5 sm:h-5" />

              </div>
              <div className="flex-1 text-xs">
                <h5 className="font-bold text-amber-900 text-xs sm:text-sm flex items-center gap-1.5">
                  <span>Peringatan Harmonisasi: Potensi Tumpang Tindih / Benturan Norma Terdeteksi!</span>
                </h5>
                <p className="mt-1 text-amber-800 leading-relaxed font-medium">
                  {aiWarningAlert}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-900">
                    Status Validasi: Tombol Persetujuan Dinonaktifkan
                  </span>

                </div>

              </div>
              <button
                type="button"
                onClick={() => setAiWarningAlert(null)}
                className="text-amber-500 hover:text-amber-700 p-1 rounded-lg"
              >
                <X size={16} />
              </button>

            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h5 className="text-sm font-bold text-slate-800">
                  Komparasi &amp; Pratinjau Draf Harmonisasi
                </h5>
                <p className="text-xs text-slate-500">
                  Gunakan Laras atau tombol Uji Harmonisasi untuk memvalidasi keselarasan draf rancangan.
                </p>
              </div>
              {isAdmin && !isSudahPenetapan && (
                <button
                  type="button"
                  onClick={handleAutoAnalyze}
                  disabled={isAiLoading || isSudahLanjutPembahasan}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  title={isSudahLanjutPembahasan ? "Dokumen telah dilanjutkan ke Tahap Pembahasan" : "Lakukan pengujian komparasi"}
                >
                  <Sparkles size={14} />
                  <span>{isAiLoading ? "Sedang Mengomparasi..." : "Uji Harmonisasi"}</span>
                </button>
              )}
            </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            <div className="lg:col-span-5 xl:col-span-5 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden h-[620px] sm:h-[700px] lg:h-[780px]">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 sm:px-5 py-3 sm:py-3.5">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 to-amber-700 text-white shadow-xs">
                    <Scale size={16} className="sm:w-[18px] sm:h-[18px]" />

                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                      <span>Laras </span>
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    </h5>
                    <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">Komparasi draf terhadap dokumen hukum yang telah terbit</p>

                  </div>

                </div>

              </div>

              {/* Chat Message List */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4 custom-scrollbar bg-slate-50/30">
                {chatMessages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-2 sm:gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                    >
                      <div
                        className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${isUser
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-amber-600 text-white shadow-xs"
                          }`}
                      >
                        {isUser ? <User size={15} className="sm:w-4 sm:h-4 text-white" /> : <Scale size={14} className="sm:w-4 sm:h-4" />}

                      </div>
                      <div
                        className={`group relative max-w-[92%] sm:max-w-[85%] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs leading-relaxed shadow-2xs ${isUser
                          ? "bg-blue-600 text-white rounded-tr-xs"
                          : msg.conflictDetected
                            ? "bg-amber-50/90 text-slate-800 border border-amber-200 rounded-tl-xs"
                            : "bg-white text-slate-800 border border-slate-200 rounded-tl-xs"
                          }`}
                      >
                        {!isUser && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-1.5 mb-2 gap-1.5">
                            <span className="font-bold text-amber-800 text-[10px] sm:text-[11px] flex items-center gap-1">
                              <CheckCircle2 size={12} className="text-amber-600" />
                              Laras
                            </span>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] text-slate-400">{msg.time}</span>

                            </div>

                          </div>
                        )}
                        <div className={`prose prose-xs max-w-none text-xs break-words overflow-x-auto leading-relaxed ${isUser ? "text-white" : "text-slate-800"}`}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({ children }) => (
                                <div className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                                  <table className="w-full text-left text-xs border-collapse">
                                    {children}
                                  </table>

                                </div>
                              ),
                              thead: ({ children }) => (
                                <thead className="border-b border-slate-200 bg-amber-50/70 text-slate-900 font-bold">
                                  {children}
                                </thead>
                              ),
                              th: ({ children }) => (
                                <th className="border-r border-slate-200 last:border-r-0 px-3.5 py-2.5 font-bold text-slate-900 text-xs">
                                  {children}
                                </th>
                              ),
                              td: ({ children }) => (
                                <td className="border-t border-r border-slate-100 last:border-r-0 px-3.5 py-2.5 align-top text-xs text-slate-700 leading-relaxed">
                                  {children}
                                </td>
                              ),
                              h1: ({ children }) => (
                                <h1 className={`text-sm font-bold mt-3 mb-1.5 ${isUser ? "text-white" : "text-slate-900"}`}>{children}</h1>
                              ),
                              h2: ({ children }) => (
                                <h2 className={`text-xs font-bold mt-2.5 mb-1 ${isUser ? "text-white" : "text-slate-900"}`}>{children}</h2>
                              ),
                              h3: ({ children }) => (
                                <h3 className={`text-xs font-semibold mt-2 mb-1 ${isUser ? "text-white" : "text-slate-800"}`}>{children}</h3>
                              ),
                              p: ({ children }) => (
                                <p className="mb-2 leading-relaxed text-xs">{children}</p>
                              ),
                              ul: ({ children }) => (
                                <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>
                              ),
                              ol: ({ children }) => (
                                <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>
                              ),
                              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                              strong: ({ children }) => (
                                <strong className={`font-bold ${isUser ? "text-white" : "text-slate-900"}`}>{children}</strong>
                              ),
                            }}
                          >
                            {msg.text}
                          </ReactMarkdown>

                        </div>

                      </div>

                    </div>
                  );
                })}

                {isAiLoading && (
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-xs animate-pulse">
                      <Scale size={16} />

                    </div>
                    <div className="rounded-2xl rounded-tl-xs border border-slate-200 bg-white px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-2xs">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <span className="inline-block h-2 w-2 rounded-full bg-amber-600 animate-ping" />
                        <span>Masih Memproses Pertanyaan Anda...</span>

                      </div>

                    </div>

                  </div>
                )}
                <div ref={chatBottomRef} />

              </div>
              {/* Chat Input */}
              <div className="border-t border-slate-200 bg-white p-2.5 sm:p-3">
                {!isAdmin ? (
                  <div className="flex items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-xs">
                    <span>Mode lihat saja. Hanya Admin yang dapat mengirim pesan atau menguji harmonisasi.</span>
                  </div>
                ) : isSudahLanjutPembahasan ? (
                  <div className="flex items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-xs">
                    <span>Dokumen telah diajukan ke tahap persetujuan. Sesi chat harmonisasi dinonaktifkan.</span>

                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendPrompt();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={inputPrompt}
                      onChange={(e) => setInputPrompt(e.target.value)}
                      placeholder="Ketik instruksi uji komparasi terhadap peraturan terpublikasi..."
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 sm:px-4 py-2 sm:py-2.5 text-xs focus:border-amber-500 focus:bg-white focus:outline-none transition min-w-0"
                    />
                    <button
                      type="submit"
                      disabled={!inputPrompt.trim() || isAiLoading}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-xs hover:bg-amber-700 transition disabled:opacity-40 cursor-pointer"
                    >
                      <Send size={15} />
                    </button>
                  </form>
                )}

              </div>

            </div>

            {/* Kolom Kanan: Pratinjau Dokumen dengan Coretan Background / Form Editor Perbaikan / Simpan Hasil */}
            <div className="lg:col-span-7 xl:col-span-7 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden h-[620px] sm:h-[700px] lg:h-[780px]">
              {/* Tab Navigation Kolom Kanan - Responsive Scroll/Wrap */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-3 sm:px-4 py-2 sm:py-2.5 gap-2">
                <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-thin max-w-full pb-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveRightTab("preview")}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 ${activeRightTab === "preview"
                      ? "bg-white text-blue-700 shadow-xs border border-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <FileText size={13} className="text-blue-600 sm:w-[14px] sm:h-[14px]" />
                    <span className="whitespace-nowrap">Pratinjau Lembar Draf</span>
                  </button>

                </div>

              </div>

              {/* Konten Tab Kanan */}
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 custom-scrollbar bg-slate-50/40">
                {activeRightTab === "preview" && (
                  <div className="space-y-4">
                    {/* List Kartu Suggestions / Temuan Harmonisasi di Atas PDF Preview */}
                    {conflictFindings.length > 0 && (
                      <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50/90 via-orange-50/70 to-yellow-50/80 p-3.5 sm:p-4 shadow-xs space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white shadow-xs">
                              <AlertTriangle size={15} />

                            </div>
                            <div>
                              <h5 className="font-extrabold text-amber-950 text-xs sm:text-sm">
                                Daftar Catatan & Petunjuk Perbaikan Draf ({conflictFindings.length} Klausul)
                              </h5>
                              <p className="text-[11px] text-amber-800">
                                Klik salah satu kartu di bawah ini untuk mengarahkan pratinjau PDF ke klausul bertanda kuning stabilo.
                              </p>

                            </div>

                          </div>

                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {paginatedConflicts.map((cf, idx) => {
                            const globalIdx = (safeConflictPage - 1) * CONFLICT_PAGE_SIZE + idx;
                            const isSelected = selectedConflict?.id === cf.id;
                            return (
                              <div
                                key={cf.id}
                                onClick={() => {
                                  setSelectedConflict(cf);
                                  if (cf.pageNumber) {
                                    setSelectedPdfPage(cf.pageNumber);
                                  }
                                }}
                                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all duration-150 shadow-2xs relative flex flex-col justify-between ${isSelected
                                    ? "border-amber-500 bg-amber-100/95 ring-2 ring-amber-400 shadow-sm"
                                    : "border-amber-200 bg-white/95 hover:bg-amber-50/80 hover:border-amber-300"
                                  }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                    <span className="font-extrabold text-amber-950 flex items-center gap-1.5">
                                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-500 text-white text-[10px] font-bold">
                                        {globalIdx + 1}
                                      </span>
                                      <span className="bg-yellow-200/90 text-amber-950 px-1.5 py-0.5 rounded font-bold border border-yellow-300">
                                        {cf.pasal}
                                      </span>
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-900 bg-amber-200/90 px-2 py-0.5 rounded-md shrink-0">
                                      Hal. {cf.pageNumber || 1}
                                    </span>

                                  </div>

                                  <div className="inline-block rounded-md bg-rose-100 text-rose-800 border border-rose-200 px-1.5 py-0.5 text-[10px] font-bold mb-1.5">
                                    {cf.kategoriBenturan}

                                  </div>

                                  <p className="text-[11px] text-slate-700 leading-snug">
                                    <strong className="text-slate-900">Acuan:</strong> {cf.regulasiAcuan}
                                  </p>
                                  <div className="mt-1.5 rounded-lg bg-yellow-100/90 border border-yellow-300/80 p-2 text-[11px] text-amber-950 font-semibold">
                                    <span className="text-rose-700 font-bold block mb-0.5">Petunjuk Perbaikan:</span>
                                    {cf.rekomendasiRevisi}

                                  </div>

                                </div>

                                <div className="mt-2 pt-2 border-t border-amber-200/60 flex items-center justify-between text-[10px]">
                                  <span className="text-amber-800 font-semibold flex items-center gap-1">
                                    <span>🎯 Klik untuk melompat ke halaman {cf.pageNumber || 1}</span>
                                  </span>
                                  {isSelected && (
                                    <span className="font-bold text-emerald-700 flex items-center gap-0.5">
                                      <CheckCircle2 size={12} /> Sedang Ditinjau
                                    </span>
                                  )}

                                </div>

                              </div>
                            );
                          })}

                        </div>

                        {totalConflictPages > 1 && (
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/80 pt-3 text-[11px]">
                            <span className="font-medium text-amber-900">
                              Menampilkan {(safeConflictPage - 1) * CONFLICT_PAGE_SIZE + 1}–
                              {Math.min(safeConflictPage * CONFLICT_PAGE_SIZE, conflictFindings.length)} dari{" "}
                              <strong>{conflictFindings.length}</strong> klausul
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={safeConflictPage <= 1}
                                onClick={() => setConflictPage((p) => Math.max(1, p - 1))}
                                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                              >
                                Sebelumnya
                              </button>
                              {Array.from({ length: totalConflictPages }, (_, i) => i + 1).map((pageNum) => (
                                <button
                                  key={pageNum}
                                  type="button"
                                  onClick={() => setConflictPage(pageNum)}
                                  className={`h-7 w-7 rounded-lg font-bold transition cursor-pointer ${pageNum === safeConflictPage
                                      ? "bg-amber-600 text-white shadow-xs"
                                      : "border border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
                                    }`}
                                >
                                  {pageNum}
                                </button>
                              ))}
                              <button
                                type="button"
                                disabled={safeConflictPage >= totalConflictPages}
                                onClick={() => setConflictPage((p) => Math.min(totalConflictPages, p + 1))}
                                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                              >
                                Berikutnya
                              </button>

                            </div>

                          </div>
                        )}

                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <FileText size={15} className="text-blue-600" />
                          <span>Rancangan Peraturan dan Keputusan</span>
                        </div>
                      </div>

                      <div className="w-full bg-slate-100 min-h-[460px] sm:min-h-[520px] flex items-center justify-center p-1 sm:p-2">
                        {draftFileUrl || pdfPreviewUrl ? (
                          <iframe
                            key={`pdf-viewer-${selectedPdfPage}-${conflictFindings.length}`}
                            src={`${draftFileUrl || pdfPreviewUrl}#page=${selectedPdfPage}&toolbar=1&navpanes=0&scrollbar=1`}
                            title="Pratinjau PDF Rancangan Peraturan dan Keputusan"
                            className="w-full h-[520px] sm:h-[600px] rounded-lg border border-slate-200 shadow-inner bg-white"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-400 gap-2 py-12">
                            <FileText size={32} className="animate-pulse text-slate-300" />
                            <p className="text-xs font-medium">Sedang menyiapkan viewer PDF...</p>

                          </div>
                        )}

                      </div>

                    </div>

                  </div>
                )}

                {activeRightTab === "editor" && (
                  <div className="space-y-4 flex flex-col h-full">
                    {/* Header Toolbar Perbaikan Dokumen (Upload Berkas PDF Perbaikan) */}
                    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50/80 to-blue-50/70 p-4 sm:p-5 shadow-xs space-y-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                          <Upload size={18} />

                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">
                            Upload Perbaikan Dokumen (PDF)
                          </h4>
                          <p className="text-xs text-slate-500">
                            Unggah berkas PDF naskah draf yang telah diselaraskan / diperbaiki. Berkas ini akan langsung memperbarui pratinjau lembar draf resmi.
                          </p>

                        </div>

                      </div>

                      <div
                        onClick={() => revisedFileInputRef.current?.click()}
                        className="group rounded-xl border border-dashed border-emerald-300 bg-white p-4 sm:p-5 text-center space-y-3 hover:border-emerald-500 hover:bg-emerald-50/30 transition cursor-pointer"
                      >
                        <div className="flex flex-col items-center justify-center gap-2 pointer-events-none">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 group-hover:scale-105 transition">
                            <FileText size={24} />

                          </div>
                          <div className="text-xs">
                            <span className="font-bold text-emerald-700 group-hover:text-emerald-800 group-hover:underline">
                              Klik untuk memilih berkas PDF
                            </span>{" "}
                            <span className="text-slate-500">atau tarik dan lepas file di sini</span>

                          </div>
                          <p className="text-[11px] text-slate-400">
                            Hanya format naskah PDF (.pdf), maksimal 30 MB
                          </p>

                        </div>

                        <input
                          ref={revisedFileInputRef}
                          id="upload-perbaikan-pdf-input"
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            handleSelectRevisedPdfFile(file);
                          }}
                          className="hidden"
                        />

                        {selectedRevisedFile && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-left cursor-default"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText size={18} className="text-emerald-700 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-emerald-950 truncate">
                                  {selectedRevisedFile.name}
                                </p>
                                <p className="text-[10px] text-emerald-700 font-medium">
                                  {(selectedRevisedFile.size / 1024 / 1024).toFixed(2)} MB • Berkas siap disimpan
                                </p>

                              </div>

                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRevisedFile(null);
                                setRevisedFilePreviewUrl(null);
                                if (revisedFileInputRef.current) revisedFileInputRef.current.value = "";
                              }}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                              title="Hapus pilihan"
                            >
                              <X size={16} />
                            </button>

                          </div>
                        )}

                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleSimpanUploadPerbaikanPdf}
                          disabled={!selectedRevisedFile || isUploadingPdf}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <CheckCircle2 size={15} />
                          <span>{isUploadingPdf ? "Menyimpan Berkas..." : "Simpan Dokumen Perbaikan"}</span>
                        </button>

                      </div>

                    </div>

                    {/* Pratinjau Berkas PDF: Hanya Muncul Ketika File Berhasil Dipilih/Diupload */}
                    {revisedFilePreviewUrl && (
                      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs flex-1 min-h-[460px] sm:min-h-[520px] animate-in fade-in duration-200">
                        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                            <FileText size={15} className="text-blue-600" />
                            <span>Pratinjau Berkas PDF yang Dipilih</span>

                          </div>
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Siap Disimpan
                          </span>

                        </div>

                        <div className="w-full bg-slate-100 min-h-[460px] sm:min-h-[520px] flex items-center justify-center p-1 sm:p-2">
                          <iframe
                            src={`${revisedFilePreviewUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                            title="Pratinjau PDF Perbaikan"
                            className="w-full h-[520px] sm:h-[600px] rounded-lg border border-slate-200 shadow-inner bg-white"
                          />

                        </div>

                      </div>
                    )}

                  </div>
                )}

              </div>

            </div>

          </div>

          </div>

        </>
      )}

      {/* Bagian Pembahasan (Tombol Tambah Pembahasan Modal + Riwayat Rapat Pembahasan) */}
      <div className="space-y-4 pt-2 border-t border-slate-200">
        {/* Modal Form Tambah Pembahasan */}
        {isPembahasanModalOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70 p-3 sm:p-5 backdrop-blur-xs overflow-hidden"
              onClick={() => setIsPembahasanModalOpen(false)}
            >
              <div
                className="flex max-h-[94vh] w-[95vw] max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                      <Upload size={16} />

                    </div>
                    <h5 className="text-sm font-bold text-slate-800">
                      Tambah Pembahasan &amp; Notulensi Rapat
                    </h5>

                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPembahasanModalOpen(false)}
                    className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                  >
                    <X size={18} />
                  </button>

                </div>
                <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                  <form
                    onSubmit={handleUploadRapat}
                    className="space-y-4"
                  >
                    {/* Pilihan Metode Rapat (Card di Paling Atas) */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-slate-700">
                        Metode Pelaksanaan Rapat <span className="text-rose-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setMetodeRapat("Offline");
                            setLokasi("");
                          }}
                          className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${metodeRapat === "Offline"
                              ? "border-blue-600 bg-blue-50/70 shadow-xs"
                              : "border-slate-200 bg-white hover:border-blue-300"
                            }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${metodeRapat === "Offline"
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-500"
                              }`}
                          >
                            <MapPin size={17} />

                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900">Rapat Offline</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              Pertemuan tatap muka di ruang rapat
                            </p>

                          </div>
                          {metodeRapat === "Offline" && (
                            <CheckCircle2 size={16} className="text-blue-600 shrink-0" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMetodeRapat("Online");
                            setLokasi("");
                          }}
                          className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition cursor-pointer ${metodeRapat === "Online"
                              ? "border-indigo-600 bg-indigo-50/70 shadow-xs"
                              : "border-slate-200 bg-white hover:border-indigo-300"
                            }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${metodeRapat === "Online"
                                ? "bg-indigo-600 text-white"
                                : "bg-slate-100 text-slate-500"
                              }`}
                          >
                            <ExternalLink size={17} />

                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900">Rapat Online</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              Pertemuan daring melalui Zoom / Google Meet
                            </p>

                          </div>
                          {metodeRapat === "Online" && (
                            <CheckCircle2 size={16} className="text-indigo-600 shrink-0" />
                          )}
                        </button>

                      </div>

                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Judul Rapat / Agenda <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={judulRapat}
                          onChange={(e) => {
                            setJudulRapat(e.target.value);
                            if (pembahasanErrors.judul_rapat) {
                              setPembahasanErrors((prev) => ({ ...prev, judul_rapat: undefined }));
                            }
                          }}
                          placeholder="Contoh: Rapat Pleno I Pembahasan Pasal 1-10"
                          className={`w-full rounded-xl border bg-slate-50/50 px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:ring-2 transition ${pembahasanErrors.judul_rapat
                            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                            : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/10"
                            }`}
                        />
                        {pembahasanErrors.judul_rapat && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600 flex items-center gap-1">
                            <AlertCircle size={12} /> {pembahasanErrors.judul_rapat}
                          </p>
                        )}

                      </div>

                      <div className="relative z-[9999]">
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                          Tanggal &amp; Waktu Rapat <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setIsDateTimeOpen((prev) => !prev)}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-700 hover:border-blue-400 focus:border-blue-500 focus:bg-white transition cursor-pointer"
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <Calendar size={15} className="text-blue-600 shrink-0" />
                              <span>
                                {tanggalRapat
                                  ? `${formatTanggalIndo(tanggalRapat.split("T")[0])} • ${tanggalRapat.split("T")[1] || "09:00"
                                  } WIB`
                                  : "Pilih tanggal & waktu rapat..."}
                              </span>
                            </span>
                            <Clock size={14} className="text-slate-400 shrink-0" />
                          </button>

                          {isDateTimeOpen && (
                            <>
                              <div
                                className="fixed inset-0 z-[9998]"
                                onClick={() => setIsDateTimeOpen(false)}
                              />
                              <div className="absolute left-0 top-full mt-2 z-[9999] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl flex flex-col sm:flex-row gap-3 w-[340px] sm:w-[430px]">
                                <div className="flex-1">
                                  {(() => {
                                    const dateStr =
                                      tanggalRapat.split("T")[0] ||
                                      new Date().toISOString().split("T")[0];
                                    const [yr, mo, dy] = dateStr.split("-").map(Number);
                                    const daysInMonth = new Date(yr, mo, 0).getDate();
                                    const firstDay = new Date(yr, mo - 1, 1).getDay();
                                    const monthName = new Intl.DateTimeFormat("id-ID", {
                                      month: "long",
                                      year: "numeric",
                                    }).format(new Date(yr, mo - 1, 1));
                                    const changeMonth = (delta: number) => {
                                      const d = new Date(yr, mo - 1 + delta, 1);
                                      const nextDate = `${d.getFullYear()}-${String(
                                        d.getMonth() + 1
                                      ).padStart(2, "0")}-${String(
                                        Math.min(dy, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())
                                      ).padStart(2, "0")}`;
                                      const timePart = tanggalRapat.split("T")[1] || "09:00";
                                      setTanggalRapat(`${nextDate}T${timePart}`);
                                    };
                                    return (
                                      <div>
                                        <div className="flex items-center justify-between mb-2">
                                          <button
                                            type="button"
                                            onClick={() => changeMonth(-1)}
                                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                                          >
                                            <ChevronLeft size={14} />
                                          </button>
                                          <span className="text-xs font-bold text-slate-800 capitalize">
                                            {monthName}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => changeMonth(1)}
                                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                                          >
                                            <ChevronRight size={14} />
                                          </button>

                                        </div>
                                        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1">
                                          {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
                                            <div key={d}>{d}</div>
                                          ))}

                                        </div>
                                        <div className="grid grid-cols-7 gap-1 text-center">
                                          {Array.from({ length: firstDay }).map((_, idx) => (
                                            <div key={`empty-${idx}`} />
                                          ))}
                                          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(
                                            (dayNum) => {
                                              const isSelected = dayNum === dy;
                                              return (
                                                <button
                                                  key={dayNum}
                                                  type="button"
                                                  onClick={() => {
                                                    const nextDate = `${yr}-${String(mo).padStart(
                                                      2,
                                                      "0"
                                                    )}-${String(dayNum).padStart(2, "0")}`;
                                                    const timePart = tanggalRapat.split("T")[1] || "09:00";
                                                    setTanggalRapat(`${nextDate}T${timePart}`);
                                                  }}
                                                  className={`h-7 w-7 rounded-lg text-xs font-semibold transition cursor-pointer ${isSelected
                                                      ? "bg-blue-600 text-white"
                                                      : "text-slate-700 hover:bg-blue-50"
                                                    }`}
                                                >
                                                  {dayNum}
                                                </button>
                                              );
                                            }
                                          )}

                                        </div>

                                      </div>
                                    );
                                  })()}

                                </div>
                                <div className="flex flex-col border-t sm:border-t-0 sm:border-l border-slate-100 pt-2 sm:pt-0 sm:pl-3">
                                  <div className="grid grid-cols-2 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                    <span>Jam</span>
                                    <span>Menit</span>

                                  </div>
                                  <div className="flex gap-1.5">
                                    <div className="w-12 max-h-52 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                                      {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0")).map(
                                        (h) => {
                                          const activeH = (tanggalRapat.split("T")[1] || "09:00").split(":")[0];
                                          return (
                                            <button
                                              key={h}
                                              type="button"
                                              onClick={() => {
                                                const datePart =
                                                  tanggalRapat.split("T")[0] ||
                                                  new Date().toISOString().split("T")[0];
                                                const minPart =
                                                  (tanggalRapat.split("T")[1] || "09:00").split(":")[1] || "00";
                                                setTanggalRapat(`${datePart}T${h}:${minPart}`);
                                              }}
                                              className={`w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${activeH === h
                                                  ? "bg-blue-600 text-white"
                                                  : "text-slate-700 hover:bg-blue-50"
                                                }`}
                                            >
                                              {h}
                                            </button>
                                          );
                                        }
                                      )}

                                    </div>
                                    <div className="w-12 max-h-52 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                                      {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map(
                                        (m) => {
                                          const activeM =
                                            (tanggalRapat.split("T")[1] || "09:00").split(":")[1] || "00";
                                          return (
                                            <button
                                              key={m}
                                              type="button"
                                              onClick={() => {
                                                const datePart =
                                                  tanggalRapat.split("T")[0] ||
                                                  new Date().toISOString().split("T")[0];
                                                const hourPart =
                                                  (tanggalRapat.split("T")[1] || "09:00").split(":")[0] || "09";
                                                setTanggalRapat(`${datePart}T${hourPart}:${m}`);
                                              }}
                                              className={`w-full rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${activeM === m
                                                  ? "bg-blue-600 text-white"
                                                  : "text-slate-700 hover:bg-blue-50"
                                                }`}
                                            >
                                              {m}
                                            </button>
                                          );
                                        }
                                      )}

                                    </div>

                                  </div>

                                </div>
                                <button
                                  type="button"
                                  onClick={() => setIsDateTimeOpen(false)}
                                  className="sm:hidden w-full rounded-xl bg-blue-600 py-1.5 text-xs font-bold text-white"
                                >
                                  Selesai
                                </button>

                              </div>
                            </>
                          )}

                        </div>
                        {pembahasanErrors.tanggal_rapat && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600 flex items-center gap-1">
                            <AlertCircle size={12} /> {pembahasanErrors.tanggal_rapat}
                          </p>
                        )}

                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          {metodeRapat === "Offline" ? "Lokasi / Tempat Rapat" : "Link Meeting Online"}
                        </label>
                        <input
                          type={metodeRapat === "Online" ? "url" : "text"}
                          value={lokasi}
                          onChange={(e) => setLokasi(e.target.value)}
                          placeholder={
                            metodeRapat === "Offline"
                              ? "Contoh: Ruang Rapat Biro Hukum"
                              : "Contoh: https://zoom.us/j/... atau https://meet.google.com/..."
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10"
                        />

                      </div>


                      <div className="md:col-span-3">
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Keterangan &amp; Catatan Rapat
                        </label>
                        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                          <FormCKEditorClient
                            value={keterangan}
                            onChange={(val: string) => setKeterangan(val)}
                          />

                        </div>

                      </div>


                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPembahasanModalOpen(false)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isAddingPembahasan}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>{isAddingPembahasan ? "Menyimpan..." : "Simpan Hasil Rapat"}</span>
                      </button>

                    </div>
                  </form>

                </div>

              </div>

            </div>,
            document.body
          )}

        {/* List Hasil Rapat */}
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Riwayat Rapat Pembahasan ({pembahasanTotal})
            </h5>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Tampilkan</span>
                <select
                  value={pembahasanLimit}
                  onChange={(e) => {
                    setPembahasanLimit(Number(e.target.value));
                    setPembahasanPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>data</span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-64">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={pembahasanSearch}
                    onChange={(e) => {
                      setPembahasanSearch(e.target.value);
                      setPembahasanPage(1);
                    }}
                    placeholder="Cari judul rapat, lokasi..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white"
                  />
                </div>
                {isAdmin && !isSudahPenetapan && (
                  <button
                    type="button"
                    onClick={() => setIsPembahasanModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition cursor-pointer shrink-0"
                  >
                    <Plus size={14} />
                    <span>Tambah Pembahasan</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="w-14 px-4 py-3">No</th>
                    <th className="px-4 py-3">Judul Rapat</th>
                    <th className="px-4 py-3">Tanggal Rapat</th>
                    <th className="px-4 py-3">Lokasi / Link</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3">Lampiran</th>
                    {isAdmin && (
                      <th className="w-20 px-4 py-3 text-center">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isPembahasanLoading ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 7 : 6}
                        className="px-4 py-10 text-center text-xs text-slate-400"
                      >
                        Memuat data rapat pembahasan...
                      </td>
                    </tr>
                  ) : paginatedPembahasanList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isAdmin ? 7 : 6}
                        className="px-4 py-10 text-center text-xs text-slate-500"
                      >
                        Belum ada data rapat pembahasan.
                      </td>
                    </tr>
                  ) : (
                    paginatedPembahasanList.map((item, idx) => {
                      const fileUrl = item.file_notulensi
                        ? item.file_notulensi.startsWith("http")
                          ? item.file_notulensi
                          : item.file_notulensi.includes("uploads/")
                            ? `${backendUrl}/${item.file_notulensi.replace(/^\/+/, "")}`
                            : `${backendUrl}/uploads/pengajuan-peraturan/${item.file_notulensi.replace(/^\/+/, "")}`
                        : null;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {(pembahasanPage - 1) * pembahasanLimit + idx + 1}
                          </td>
                        <td className="px-4 py-3 text-xs font-bold text-slate-800">
                          {item.judul_rapat}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatTanggalIndo(item.tanggal_rapat)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {(item as any).lokasi ? (
                            /^https?:\/\//i.test(String((item as any).lokasi).trim()) ? (
                              <a
                                href={String((item as any).lokasi).trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {(item as any).lokasi}
                              </a>
                            ) : (
                              <span>{(item as any).lokasi}</span>
                            )
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                          {item.keterangan ? (
                            <div
                              className="prose prose-xs max-w-none text-xs text-slate-600 line-clamp-3"
                              dangerouslySetInnerHTML={{ __html: item.keterangan }}
                            />
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {fileUrl ? (
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
                            >
                              <FileText size={13} />
                              <span>Lihat PDF</span>
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-center">
                            <div className="relative inline-block text-left">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenPembahasanMenuId(
                                    openPembahasanMenuId === item.id ? null : item.id
                                  )
                                }
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
                              >
                                <MoreVertical size={15} />
                              </button>
                              {openPembahasanMenuId === item.id && (() => {
                                const evidenceArr = Array.isArray((item as any).file_dokumentasi)
                                  ? (item as any).file_dokumentasi
                                  : [];
                                const hasUploaded = Boolean(fileUrl) || evidenceArr.length > 0;
                                return (
                                <div className="absolute right-0 z-[9999] mt-1.5 w-44 origin-top-right rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg text-left">
                                  {!hasUploaded && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenPembahasanMenuId(null);
                                        setUploadDokumenTarget(item);
                                        setUploadDokumenFile(null);
                                        setUploadEvidenceFiles([]);
                                        setModalPreviewFile(null);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                                    >
                                      <Upload size={14} className="text-blue-600" />
                                      <span>Upload Dokumen</span>
                                    </button>
                                  )}
                                  {hasUploaded && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenPembahasanMenuId(null);
                                        setDetailPembahasanItem(item);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                                    >
                                      <Eye size={14} className="text-emerald-600" />
                                      <span>Detail</span>
                                    </button>
                                  )}
                                  {fileUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenPembahasanMenuId(null);
                                        setHarmonisasiModalItem({
                                          id: item.id,
                                          judul_rapat: item.judul_rapat,
                                          fileUrl,
                                        });
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                                    >
                                      <Scale size={14} className="text-blue-600" />
                                      <span>Harmonisasi</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenPembahasanMenuId(null);
                                      setDeleteRapatTarget({
                                        id: item.id,
                                        title: item.judul_rapat,
                                      });
                                    }}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                                  >
                                    <Trash2 size={14} className="text-rose-600" />
                                    <span>Hapus Data</span>
                                  </button>
                                </div>
                                );
                              })()}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row">
              <div>
                Menampilkan{" "}
                {paginatedPembahasanList.length === 0
                  ? 0
                  : (pembahasanPage - 1) * pembahasanLimit + 1}{" "}
                - {(pembahasanPage - 1) * pembahasanLimit + paginatedPembahasanList.length}{" "}
                dari {pembahasanTotal} data
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pembahasanPage <= 1}
                  onClick={() => setPembahasanPage(1)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  «
                </button>
                <button
                  type="button"
                  disabled={pembahasanPage <= 1}
                  onClick={() => setPembahasanPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ‹
                </button>
                {Array.from({ length: pembahasanTotalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPembahasanPage(p)}
                      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-xs font-semibold transition ${
                        p === pembahasanPage
                          ? "bg-blue-600 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={pembahasanPage >= pembahasanTotalPages}
                  onClick={() =>
                    setPembahasanPage((p) => Math.min(pembahasanTotalPages, p + 1))
                  }
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ›
                </button>
                <button
                  type="button"
                  disabled={pembahasanPage >= pembahasanTotalPages}
                  onClick={() => setPembahasanPage(pembahasanTotalPages)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  »
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Modal Large Upload Evidence & Perbaikan Dokumen Rancangan */}
        {uploadDokumenTarget &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
              onClick={() => setUploadDokumenTarget(null)}
            >
              <div
                className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Upload size={18} />
                    </div>
                    <div>
                      <h5 className="text-sm font-bold text-slate-900">
                        Upload Dokumen &amp; Evidence Rapat
                      </h5>
                      <p className="text-xs text-slate-500">
                        {uploadDokumenTarget.judul_rapat}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadDokumenTarget(null);
                      setModalPreviewFile(null);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!uploadDokumenFile && uploadEvidenceFiles.length === 0) {
                      toast.error("Pilih minimal 1 file perbaikan dokumen atau evidence");
                      return;
                    }
                    const fd = new FormData();
                    if (uploadDokumenFile) {
                      fd.append("file_notulensi", uploadDokumenFile);
                    }
                    uploadEvidenceFiles.forEach((f) => {
                      fd.append("file_dokumentasi", f);
                    });
                    uploadPembahasanDokumen(
                      {
                        draftId: draft.id,
                        pembahasanId: uploadDokumenTarget.id,
                        formData: fd,
                      },
                      {
                        onSuccess: () => {
                          setUploadDokumenTarget(null);
                          setUploadDokumenFile(null);
                          setUploadEvidenceFiles([]);
                          setModalPreviewFile(null);
                        },
                      }
                    );
                  }}
                  className="flex flex-1 flex-col overflow-hidden"
                >
                  <div className="flex-1 space-y-5 p-6 overflow-y-auto">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700">
                        Upload Evidence (Foto / PDF)
                      </label>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-blue-400 hover:bg-blue-50/30">
                        <Upload size={18} className="mb-1.5 text-blue-600" />
                        <p className="text-xs font-bold text-slate-700">
                          {uploadEvidenceFiles.length > 0
                            ? `${uploadEvidenceFiles.length} file evidence dipilih`
                            : "Pilih foto dokumentasi atau evidence rapat"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Bisa pilih lebih dari 1 file • JPG, PNG, atau PDF (Maks. 10 MB)
                        </p>
                        <input
                          type="file"
                          multiple
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length > 0) {
                              setUploadEvidenceFiles((prev) => [...prev, ...files]);
                            }
                            e.target.value = "";
                          }}
                          className="hidden"
                        />
                      </label>
                      {uploadEvidenceFiles.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {uploadEvidenceFiles.map((f, i) => (
                            <div
                              key={`${f.name}-${i}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                            >
                              <span className="truncate max-w-[200px]">{f.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setModalPreviewFile({
                                    url: URL.createObjectURL(f),
                                    name: f.name,
                                    isImage: f.type.startsWith("image/"),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-600 hover:bg-blue-100 cursor-pointer"
                                title="Preview file"
                              >
                                <Eye size={12} />
                                <span>Preview</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setUploadEvidenceFiles((prev) =>
                                    prev.filter((_, idx) => idx !== i)
                                  )
                                }
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700">
                        Upload File Perbaikan Dokumen Rancangan (PDF)
                      </label>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-blue-400 hover:bg-blue-50/30">
                        <Upload size={18} className="mb-1.5 text-blue-600" />
                        <p className="text-xs font-bold text-slate-700">
                          {uploadDokumenFile
                            ? uploadDokumenFile.name
                            : "Pilih file PDF perbaikan dokumen rancangan"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Format PDF • Maksimal 30 MB
                        </p>
                        <input
                          type="file"
                          accept="application/pdf"
                          onChange={(e) => {
                            setUploadDokumenFile(e.target.files?.[0] || null);
                          }}
                          className="hidden"
                        />
                      </label>
                      {uploadDokumenFile && (
                        <div className="mt-2.5 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/50 px-3 py-2">
                          <span className="truncate text-xs font-semibold text-blue-900">
                            {uploadDokumenFile.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setModalPreviewFile({
                                  url: URL.createObjectURL(uploadDokumenFile),
                                  name: uploadDokumenFile.name,
                                  isImage: false,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                            >
                              <Eye size={12} />
                              <span>Preview</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setUploadDokumenFile(null)}
                              className="rounded-lg border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-slate-100 bg-white px-6 py-4 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadDokumenTarget(null);
                        setModalPreviewFile(null);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isUploadingPembahasanDokumen}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Upload size={14} />
                      <span>
                        {isUploadingPembahasanDokumen ? "Mengunggah..." : "Simpan Dokumen"}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        {/* Modal Fullscreen Dokumen Harmonisasi (Chat AI + Pratinjau PDF Perbaikan) */}
        {harmonisasiModalItem &&
          typeof document !== "undefined" &&
          createPortal(
            <div className="fixed inset-0 z-[99999] flex flex-col bg-slate-900/75 p-2 sm:p-4 backdrop-blur-xs">
              <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Scale size={18} />
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-sm font-bold text-slate-900 truncate">
                        Komparasi &amp; Pratinjau Draf Harmonisasi — {harmonisasiModalItem.judul_rapat}
                      </h5>
                      <p className="text-xs text-slate-500">
                        Gunakan Laras atau tombol Uji Harmonisasi untuk memvalidasi dokumen perbaikan.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!!pembahasanHarmonisasiLoading[harmonisasiModalItem.id]}
                      onClick={() =>
                        handleSendPembahasanChat(
                          harmonisasiModalItem,
                          "Lakukan uji harmonisasi dan komparasi menyeluruh terhadap dokumen perbaikan rancangan ini dibandingkan dengan peraturan perundang-undangan yang telah terpublikasi.",
                          true
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles size={14} />
                      <span>
                        {pembahasanHarmonisasiLoading[harmonisasiModalItem.id]
                          ? "Sedang Mengomparasi..."
                          : "Uji Harmonisasi"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHarmonisasiModalItem(null)}
                      className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-5 overflow-hidden bg-slate-50/40">
                  {/* Kiri: Asisten Chat */}
                  <div className="lg:col-span-5 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden h-full">
                    <div className="flex items-center gap-2.5 border-b border-slate-100 bg-slate-50/80 px-4 py-3 shrink-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 to-amber-700 text-white shadow-xs">
                        <Scale size={16} />
                      </div>
                      <div className="min-w-0">
                        <h6 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <span>Laras</span>
                          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        </h6>
                        <p className="text-[11px] text-slate-400 truncate">
                          Komparasi draf perbaikan terhadap dokumen hukum terbit
                        </p>
                      </div>
                    </div>

                    <div
                      ref={(el) => {
                        pembahasanChatScrollRefs.current[harmonisasiModalItem.id] = el;
                      }}
                      className="relative flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40 custom-scrollbar"
                    >
                      {(pembahasanChats[harmonisasiModalItem.id] || [
                        {
                          id: "init",
                          role: "assistant" as const,
                          text: `Halo! Saya asisten penelaah dan komparasi harmonisasi regulasi.\nSaya siap menelaah dokumen perbaikan "${harmonisasiModalItem.judul_rapat}" serta membandingkannya terhadap peraturan perundang-undangan yang telah terpublikasi.`,
                          time: "",
                        },
                      ]).map((msg, idx) => (
                        <div
                          key={msg.id || idx}
                          className={`flex gap-2.5 ${
                            msg.role === "user" ? "justify-end" : "justify-start"
                          }`}
                        >
                          {msg.role === "assistant" && (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white mt-0.5">
                              <Scale size={13} />
                            </div>
                          )}
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                              msg.role === "user"
                                ? "bg-blue-600 text-white"
                                : "border border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {msg.role === "assistant" ? (
                              <div className="prose prose-xs max-w-none text-xs break-words overflow-x-auto leading-relaxed text-slate-800">
                                <ReactMarkdown
                                  remarkPlugins={[remarkGfm]}
                                  components={{
                                    table: ({ children }) => (
                                      <div className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                                        <table className="w-full text-left text-xs border-collapse">
                                          {children}
                                        </table>
                                      </div>
                                    ),
                                    thead: ({ children }) => (
                                      <thead className="border-b border-slate-200 bg-amber-50/70 text-slate-900 font-bold">
                                        {children}
                                      </thead>
                                    ),
                                    th: ({ children }) => (
                                      <th className="border-r border-slate-200 last:border-r-0 px-3.5 py-2.5 font-bold text-slate-900 text-xs">
                                        {children}
                                      </th>
                                    ),
                                    td: ({ children }) => (
                                      <td className="border-t border-r border-slate-100 last:border-r-0 px-3.5 py-2.5 align-top text-xs text-slate-700 leading-relaxed">
                                        {children}
                                      </td>
                                    ),
                                    p: ({ children }) => (
                                      <p className="mb-2 leading-relaxed text-xs">{children}</p>
                                    ),
                                    ul: ({ children }) => (
                                      <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>
                                    ),
                                    ol: ({ children }) => (
                                      <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>
                                    ),
                                    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                                    strong: ({ children }) => (
                                      <strong className="font-bold text-slate-900">{children}</strong>
                                    ),
                                  }}
                                >
                                  {msg.text}
                                </ReactMarkdown>
                              </div>
                            ) : (
                              <p className="whitespace-pre-line">{msg.text}</p>
                            )}
                          </div>
                        </div>
                      ))}

                      {pembahasanHarmonisasiLoading[harmonisasiModalItem.id] ? (
                        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                          <Loader2 size={14} className="animate-spin" />
                          <span>Sedang membaca &amp; mengomparasi dokumen perbaikan...</span>
                        </div>
                      ) : pembahasanLoading[harmonisasiModalItem.id] ? (
                        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                          <Loader2 size={14} className="animate-spin text-amber-600" />
                          <span>Mengetik balasan...</span>
                        </div>
                      ) : null}

                      {(pembahasanChats[harmonisasiModalItem.id]?.length ?? 0) > 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const el =
                              pembahasanChatScrollRefs.current[harmonisasiModalItem.id];
                            if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                          }}
                          title="Scroll ke bawah"
                          className="sticky bottom-2 float-right z-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-100 cursor-pointer"
                        >
                          <ArrowDown size={15} />
                        </button>
                      )}
                    </div>

                    <div className="border-t border-slate-100 bg-white p-3 shrink-0">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendPembahasanChat(harmonisasiModalItem);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={pembahasanInputs[harmonisasiModalItem.id] || ""}
                          onChange={(e) =>
                            setPembahasanInputs((prev) => ({
                              ...prev,
                              [harmonisasiModalItem.id]: e.target.value,
                            }))
                          }
                          disabled={!!pembahasanLoading[harmonisasiModalItem.id]}
                          placeholder="Ketik instruksi uji komparasi terhadap peraturan terpublikasi..."
                          className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-amber-500 focus:bg-white transition disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={
                            !!pembahasanLoading[harmonisasiModalItem.id] ||
                            !(pembahasanInputs[harmonisasiModalItem.id] || "").trim()
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 transition cursor-pointer shrink-0"
                        >
                          <Send size={14} />
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Kanan: Pratinjau PDF Dokumen Perbaikan */}
                  <div className="lg:col-span-7 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden h-full">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2.5 shrink-0">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-2xs">
                        <FileText size={14} className="text-blue-600" />
                        <span>Pratinjau Lembar Draf (Dokumen Perbaikan)</span>
                      </span>
                    </div>
                    <div className="flex-1 bg-slate-100 p-2">
                      <iframe
                        src={`${harmonisasiModalItem.fileUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                        title={`Dokumen Harmonisasi ${harmonisasiModalItem.judul_rapat}`}
                        className="h-full w-full rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Modal Detail Pembahasan (Evidence & Dokumen Perbaikan Rancangan) */}
        {detailPembahasanItem &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
              onClick={() => setDetailPembahasanItem(null)}
            >
              <div
                className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Eye size={18} />
                    </div>
                    <div>
                      <h5 className="text-sm font-bold text-slate-900">
                        Detail Dokumen &amp; Evidence Rapat
                      </h5>
                      <p className="text-xs text-slate-500">
                        {detailPembahasanItem.judul_rapat}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailPembahasanItem(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto">
                  <div>
                    <h6 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      Evidence Rapat
                    </h6>
                    {Array.isArray(detailPembahasanItem.file_dokumentasi) &&
                    detailPembahasanItem.file_dokumentasi.length > 0 ? (
                      <div className="space-y-2">
                        {detailPembahasanItem.file_dokumentasi.map(
                          (fname: string, idx: number) => {
                            const url = fname.startsWith("http")
                              ? fname
                              : `${backendUrl}/uploads/pengajuan-peraturan/${fname.replace(/^\/+/, "")}`;
                            const isImg = /\.(png|jpe?g|webp|gif)$/i.test(fname);
                            return (
                              <div
                                key={`${fname}-${idx}`}
                                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5"
                              >
                                <span className="truncate text-xs font-medium text-slate-700">
                                  {fname}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModalPreviewFile({
                                      url,
                                      name: fname,
                                      isImage: isImg,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer shrink-0"
                                >
                                  <Eye size={13} />
                                  <span>Preview</span>
                                </button>
                              </div>
                            );
                          }
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Belum ada file evidence.
                      </p>
                    )}
                  </div>

                  <div>
                    <h6 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      Dokumen Perbaikan Rancangan (PDF)
                    </h6>
                    {detailPembahasanItem.file_notulensi ? (
                      (() => {
                        const pdfName = String(detailPembahasanItem.file_notulensi);
                        const pdfUrl = pdfName.startsWith("http")
                          ? pdfName
                          : pdfName.includes("uploads/")
                            ? `${backendUrl}/${pdfName.replace(/^\/+/, "")}`
                            : `${backendUrl}/uploads/pengajuan-peraturan/${pdfName.replace(/^\/+/, "")}`;
                        return (
                          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/50 px-4 py-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText size={16} className="text-blue-600 shrink-0" />
                              <span className="truncate text-xs font-semibold text-blue-900">
                                {pdfName}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setModalPreviewFile({
                                  url: pdfUrl,
                                  name: pdfName,
                                  isImage: false,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer shrink-0"
                            >
                              <Eye size={13} />
                              <span>Preview PDF</span>
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Belum ada dokumen perbaikan rancangan.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 px-6 py-3.5">
                  <button
                    type="button"
                    onClick={() => setDetailPembahasanItem(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Modal Preview File (Evidence / Perbaikan Dokumen) */}
        {modalPreviewFile &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[999999] flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs"
              onClick={() => setModalPreviewFile(null)}
            >
              <div
                className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 shrink-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 truncate">
                    <Eye size={15} className="text-blue-600 shrink-0" />
                    <span className="truncate">Preview: {modalPreviewFile.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalPreviewFile(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="flex-1 bg-slate-100 p-3 flex items-center justify-center overflow-hidden">
                  {modalPreviewFile.isImage ? (
                    <img
                      src={modalPreviewFile.url}
                      alt={modalPreviewFile.name}
                      className="max-h-full max-w-full rounded-lg object-contain shadow-xs"
                    />
                  ) : (
                    <iframe
                      src={`${modalPreviewFile.url}#toolbar=1&navpanes=0&scrollbar=1`}
                      title={modalPreviewFile.name}
                      className="h-full w-full rounded-lg border border-slate-200 bg-white"
                    />
                  )}
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* Modal Konfirmasi Hapus Rapat Custom */}
        {deleteRapatTarget &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs overflow-hidden"
              onClick={() => setDeleteRapatTarget(null)}
            >
              <div
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                    <Trash2 size={18} />

                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-slate-900">
                      Hapus Data Rapat Pembahasan?
                    </h5>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Apakah Anda yakin ingin menghapus data rapat{" "}
                      <strong className="text-slate-800">
                        &ldquo;{deleteRapatTarget.title}&rdquo;
                      </strong>
                      ? Tindakan ini tidak dapat dibatalkan.
                    </p>

                  </div>

                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteRapatTarget(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = deleteRapatTarget.id;
                      setDeleteRapatTarget(null);
                      deletePembahasan(targetId, {
                        onSuccess: () => toast.success("Data rapat berhasil dihapus"),
                      });
                    }}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer"
                  >
                    Ya, Hapus
                  </button>

                </div>

              </div>

            </div>,
            document.body
          )}

        {/* Modal Preview PDF */}
        {previewPdfUrl &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/75 p-2 sm:p-4 backdrop-blur-xs overflow-hidden"
              onClick={() => setPreviewPdfUrl(null)}
            >
              <div
                className="flex h-[94vh] w-[96vw] max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                      <FileText size={16} />

                    </div>
                    <h5 className="text-sm font-bold text-slate-800">
                      {previewPdfTitle}
                    </h5>

                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewPdfUrl(null)}
                    className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                  >
                    <X size={18} />
                  </button>

                </div>
                <div className="flex-1 bg-slate-100 p-2 overflow-hidden">
                  <iframe
                    src={previewPdfUrl}
                    className="h-full w-full rounded-xl border border-slate-200 bg-white shadow-inner"
                    title="Preview PDF"
                  />

                </div>

              </div>

            </div>,
            document.body
          )}

      </div>
    </div>
  );
}

// ------------------- TAHAP 4: PERSETUJUAN MULTI-PERSON VIEW -------------------
function TabPersetujuan({
  draft,
  onNext,
  onBackToHarmonisasi,
}: {
  draft: PengajuanPeraturan;
  onNext?: () => void;
  onBackToHarmonisasi?: () => void;
}) {
  const backendUrl = process.env.NEXT_PUBLIC_APP_BACKEND_URL || "http://localhost:8080";
  const session = SessionHook();
  const currentLoggedInUserId = session?.data?.data?.id ? String(session.data.data.id) : "";
  const currentLoggedInRole = (session?.data?.data?.role || "").toLowerCase();
  const currentLoggedInNama = (session?.data?.data?.nama || "").toLowerCase();
  const isAdmin = currentLoggedInRole === "admin";

  const { mutate: addPejabat, isPending: isAdding } = useAddPejabatPersetujuan();
  const { mutate: updateStatus, isPending: isUpdatingStatus } = useUpdateStatusPersetujuan();
  const { mutate: deletePejabat } = useDeletePejabatPersetujuan();
  const { mutate: updateTahap, isPending: isUpdatingTahap } = useUpdateTahapanPengajuan();

  // Ambil daftar user admin via MasterOptions pengajuan peraturan
  const { data: adminOptionsFromApi } = useMasterOptions("admin");

  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [formErrors, setFormErrors] = useState<{ user_id?: string }>({});

  const persetujuanList = draft.persetujuan_list || [];

  // Filter daftar opsi admin: jika akun admin sudah ada di persetujuanList (sudah ditunjuk),
  // sembunyikan (hidden) dari dropdown agar tidak bisa dipilih ulang.
  const adminSelectOptions: SelectSearchOption[] = useMemo(() => {
    if (adminOptionsFromApi && Array.isArray(adminOptionsFromApi)) {
      return adminOptionsFromApi
        .filter((item: any) => {
          const userIdStr = String(item.value);
          const userNameStr = String(item.label || "").toLowerCase().trim();
          const alreadyChosen = persetujuanList.some(
            (p) =>
              (p.user_id && String(p.user_id) === userIdStr) ||
              (p.nama_pejabat && p.nama_pejabat.toLowerCase().trim() === userNameStr)
          );
          return !alreadyChosen;
        })
        .map((item: any) => ({
          value: String(item.value),
          label: item.label,
        }));
    }
    return [];
  }, [adminOptionsFromApi, persetujuanList]);

  // Fungsi pencarian API pengguna (admin)
  const handleSearchAdminApi = async (query: string): Promise<SelectSearchOption[]> => {
    try {
      const res = await fetchMasterOptions("admin", query);
      if (res && Array.isArray(res)) {
        return res
          .filter((item: any) => {
            const userIdStr = String(item.value);
            const userNameStr = String(item.label || "").toLowerCase().trim();
            const alreadyChosen = persetujuanList.some(
              (p) =>
                (p.user_id && String(p.user_id) === userIdStr) ||
                (p.nama_pejabat && p.nama_pejabat.toLowerCase().trim() === userNameStr)
            );
            return !alreadyChosen;
          })
          .map((item: any) => ({
            value: String(item.value),
            label: item.label,
          }));
      }
    } catch (e) {
      // Abaikan jika error
    }
    return [];
  };

  // Modal State Penolakan & Hapus
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [targetRejectItem, setTargetRejectItem] = useState<PersetujuanItem | null>(null);
  const [alasanPenolakan, setAlasanPenolakan] = useState("");
  const [fileLampiranPenolakan, setFileLampiranPenolakan] = useState<File | null>(null);
  const [itemToDelete, setItemToDelete] = useState<PersetujuanItem | null>(null);

  const handleSelectAdmin = (userId: string) => {
    setSelectedUserId(userId);
    setFormErrors((prev) => ({ ...prev, user_id: undefined }));
  };

  const handleAddPejabat = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    if (!isAdmin) {
      toast.error("Hanya role Admin yang dapat menunjuk persetujuan.");
      return;
    }

    if (persetujuanList.length >= 1) {
      toast.error("Persetujuan cukup menggunakan 1 orang Admin saja.");
      return;
    }

    // Validasi Zod Schema
    const validationResult = PenunjukanPejabatSchema.safeParse({
      user_id: selectedUserId,
    });

    if (!validationResult.success) {
      const fieldErrors: { user_id?: string } = {};
      const issues = validationResult.error.issues || (validationResult.error as any).errors || [];
      issues.forEach((err: any) => {
        const field = err.path?.[0] as "user_id";
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = err.message;
        }
      });
      setFormErrors(fieldErrors);
      const firstMsg = issues[0]?.message || "Silakan pilih admin terlebih dahulu";
      toast.error(firstMsg);
      return;
    }

    const selectedOption = adminSelectOptions.find((u) => String(u.value) === selectedUserId);
    const nama = selectedOption?.label || "Pejabat Persetujuan";

    addPejabat(
      {
        draftId: draft.id,
        payload: {
          user_id: selectedUserId,
          nama_pejabat: nama,
          jabatan: "Admin",
        },
      },
      {
        onSuccess: () => {
          setSelectedUserId("");
          setFormErrors({});
          toast.success("Admin persetujuan berhasil ditambahkan!");
        },
      }
    );
  };

  const isSudahDisetujui = persetujuanList.some((item) => item.status === "Disetujui");
  const adaYangMenolak = persetujuanList.some((item) => item.status === "Ditolak");

  const handleSimpanPenunjukan = () => {
    if (persetujuanList.length === 0) {
      toast.error("Tunjuk minimal 1 orang admin terlebih dahulu!");
      return;
    }

    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: draft.tahapan || "Persetujuan",
          status_penunjukan_pejabat: "Disimpan",
        },
      },
      {
        onSuccess: () => {
          toast.success("Daftar pejabat persetujuan telah difinalisasi dan disimpan!");
        },
      }
    );
  };

  const handleLanjutKeProsun = () => {
    updateTahap(
      {
        id: draft.id,
        payload: {
          tahapan: "Pembahasan",
          status: "Daftar Prosun / Non Prosun",
        },
      },
      {
        onSuccess: () => {
          toast.success("Rancangan peraturan berhasil dilanjutkan ke Tahap 3: Daftar Prosun & Non-Prosun!");
          if (onNext) onNext();
        },
      }
    );
  };

  const handleOpenRejectModal = (item: PersetujuanItem) => {
    setTargetRejectItem(item);
    setAlasanPenolakan("");
    setFileLampiranPenolakan(null);
    setRejectModalOpen(true);
  };

  const handleSubmitPenolakan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRejectItem) return;
    if (!alasanPenolakan.trim()) {
      toast.error("Pesan / alasan penolakan wajib diisi!");
      return;
    }

    updateStatus(
      {
        persetujuanId: targetRejectItem.id,
        payload: {
          status: "Ditolak",
          catatan: alasanPenolakan.trim(),
          file_lampiran: fileLampiranPenolakan,
        },
      },
      {
        onSuccess: () => {
          setRejectModalOpen(false);
          setTargetRejectItem(null);
          setAlasanPenolakan("");
          setFileLampiranPenolakan(null);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-blue-900">
            Tahap 2: Persetujuan Admin
          </h4>
          <p className="mt-1 text-xs text-blue-700">
            Permohonan persetujuan ditujukan ke Admin. Jika disetujui, pengajuan dilanjutkan ke tahap berikutnya; jika ditolak, pengajuan dihentikan dan tidak dapat diedit atau dihapus.
          </p>

        </div>
        <div>
          {draft.tahapan === "Pembahasan" ||
            draft.tahapan === "Harmonisasi" ||
            draft.tahapan === "Penetapan" ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 border border-emerald-200 shrink-0">
              <CheckCircle2 size={15} className="text-emerald-600" />
              <span>Telah Dilanjutkan ke Tahap 3</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleLanjutKeProsun}
              disabled={!isSudahDisetujui || isUpdatingTahap}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
              title={
                !isSudahDisetujui
                  ? "Menunggu Admin menyetujui dokumen terlebih dahulu"
                  : "Lanjut ke Tahap 3: Daftar Program Penyusunan & Non-Program Penyusunan"
              }
            >
              <span>Lanjut ke Daftar Prosun &amp; Non-Prosun</span>
              <ChevronRight size={15} />
            </button>
          )}

        </div>

      </div>

      {isSudahDisetujui && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-emerald-900 font-semibold">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>
              {draft.tahapan === "Pembahasan" ||
                draft.tahapan === "Harmonisasi" ||
                draft.tahapan === "Penetapan" ? (
                <>Dokumen telah disetujui oleh Admin dan dilanjutkan ke Tahap 3.</>
              ) : (
                <>
                  Dokumen telah disetujui oleh Admin. Silakan klik tombol{" "}
                  <strong>Lanjut ke Daftar Prosun &amp; Non-Prosun</strong> untuk melanjutkan ke Tahap 3.
                </>
              )}
            </span>

          </div>
          <span className="rounded-full bg-emerald-200/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
            Disetujui
          </span>

        </div>
      )}

      {/* Checklist Table (1 baris Persetujuan Admin tanpa nama & tanpa file lampiran) */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white scrollbar-thin">
        <table className="w-full text-left text-xs text-slate-600 min-w-[440px]">
          <thead className="border-b border-slate-100 bg-slate-50 font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Pesan / Alasan Catatan</th>
              <th className="px-4 py-3 text-center">Keputusan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(() => {
              const activeItem =
                persetujuanList.find((item) => item.status === "Disetujui") ||
                persetujuanList.find((item) => item.status === "Ditolak") ||
                persetujuanList.find(
                  (item) =>
                    item.user_id &&
                    currentLoggedInUserId &&
                    String(item.user_id) === currentLoggedInUserId
                ) ||
                persetujuanList[0];

              if (!activeItem) {
                return (
                  <tr>
                    <td colSpan={2} className="px-4 py-8 text-center text-slate-400">
                      Belum ada akun ber-role Admin yang terdaftar di sistem.
                    </td>
                  </tr>
                );
              }

              return (
                <tr className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 text-slate-600 max-w-md">
                    {activeItem.catatan ? (
                      <p className="line-clamp-2 text-xs" title={activeItem.catatan}>
                        {activeItem.catatan}
                      </p>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {activeItem.status === "Disetujui" ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                        ✓ Disetujui
                      </span>
                    ) : activeItem.status === "Ditolak" ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                        ✕ Ditolak
                      </span>
                    ) : isAdmin ? (
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateStatus({
                              persetujuanId: activeItem.id,
                              payload: { status: "Disetujui" },
                            })
                          }
                          disabled={isUpdatingStatus}
                          className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-50"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRejectModal(activeItem)}
                          disabled={isUpdatingStatus}
                          className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                        >
                          Tolak
                        </button>

                      </div>
                    ) : (
                      <span className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-500">
                        Menunggu Persetujuan Admin
                      </span>
                    )}
                  </td>
                </tr>
              );
            })()}
          </tbody>
        </table>

      </div>

      {/* Modal Dialog Form Penolakan Dokumen */}
      {rejectModalOpen && targetRejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-700 font-bold text-sm sm:text-base">
                <AlertTriangle size={18} />
                <span>Form Penolakan Persetujuan Dokumen</span>

              </div>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>

            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-900 leading-relaxed">
              Penolakan pada tahap <strong>Persetujuan</strong> akan menghentikan proses pengajuan ini. Dokumen yang ditolak tidak dapat diedit, dihapus, atau dilanjutkan.

            </div>

            <form onSubmit={handleSubmitPenolakan} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pesan / Alasan Penolakan <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={alasanPenolakan}
                  onChange={(e) => setAlasanPenolakan(e.target.value)}
                  placeholder="Tuliskan alasan atau catatan penolakan..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed focus:border-rose-500 focus:outline-none bg-slate-50/50 custom-scrollbar"
                />

              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                >
                  <AlertTriangle size={14} />
                  <span>{isUpdatingStatus ? "Menolak..." : "Tolak Pengajuan"}</span>
                </button>

              </div>
            </form>

          </div>

        </div>
      )}

      {/* Modal Dialog Konfirmasi Hapus Pejabat Persetujuan */}
      <ConfirmDeleteModal
        open={Boolean(itemToDelete)}
        title="Hapus Penunjukan Pejabat"
        description={`Apakah Anda yakin ingin menghapus penunjukan pejabat "${itemToDelete?.nama_pejabat}" dari daftar persetujuan?`}
        onClose={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) {
            deletePejabat(itemToDelete.id);
            setItemToDelete(null);
          }
        }}
      />
    </div>
  );
}

// ------------------- TAHAP 5: PENETAPAN & PUBLIKASI VIEW -------------------
function TabPenetapan({
  draft,
  onClose,
}: {
  draft: PengajuanPeraturan;
  onClose: () => void;
}) {
  const { mutate: penetapanPublikasi, isPending } = useSubmitPenetapanPublikasi();
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const { data: apiSubject } = useMasterOptions("subject");
  const { data: apiStatus } = useMasterOptions("status");

  // Nilai otomatis diambil dari data form awal pengajuan
  const [nomorPenetapan, setNomorPenetapan] = useState(
    draft.nomor_penetapan || draft.nomor_rancangan || ""
  );
  const [tanggalPenetapan, setTanggalPenetapan] = useState(() => {
    if (draft.tanggal_penetapan) return draft.tanggal_penetapan.split("T")[0];
    if (draft.target_penetapan) return draft.target_penetapan.split("T")[0];
    return new Date().toISOString().split("T")[0];
  });
  const [tanggalPengundangan, setTanggalPengundangan] = useState(() => {
    if (draft.tanggal_pengundangan) return draft.tanggal_pengundangan.split("T")[0];
    return new Date().toISOString().split("T")[0];
  });
  const [tanggalBerlaku, setTanggalBerlaku] = useState(() => {
    if (draft.tanggal_berlaku) return draft.tanggal_berlaku.split("T")[0];
    return new Date().toISOString().split("T")[0];
  });
  const [sumber, setSumber] = useState((draft as any).sumber || "");
  const [subject, setSubject] = useState((draft as any).subject || (draft as any).subjek || "");
  const [statusDokumen, setStatusDokumen] = useState(draft.status_dokumen || "Berlaku");
  const [tempatPenetapan, setTempatPenetapan] = useState(
    draft.tempat_penetapan || "Jakarta"
  );
  const [formErrors, setFormErrors] = useState<{
    nomor_penetapan?: string;
    tanggal_penetapan?: string;
    tempat_penetapan?: string;
  }>({});

  const isPublished = draft.status === "Ditetapkan" || !!draft.id_dokumen_hukum_terbit;

  const handlePenetapan = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const validationResult = PenetapanPublikasiSchema.safeParse({
      nomor_penetapan: nomorPenetapan,
      tanggal_penetapan: tanggalPenetapan,
      tempat_penetapan: tempatPenetapan,
    });

    if (!validationResult.success) {
      const fieldErrors: {
        nomor_penetapan?: string;
        tanggal_penetapan?: string;
        tempat_penetapan?: string;
      } = {};
      const issues = validationResult.error.issues || (validationResult.error as any).errors || [];
      issues.forEach((err: any) => {
        const field = err.path?.[0] as keyof typeof fieldErrors;
        if (field && !fieldErrors[field]) {
          fieldErrors[field] = err.message;
        }
      });
      setFormErrors(fieldErrors);
      const firstMsg = issues[0]?.message || "Silakan lengkapi formulir penetapan";
      toast.error(firstMsg);
      return;
    }

    const fd = new FormData();
    fd.append("nomor_penetapan", nomorPenetapan.trim());
    fd.append("tanggal_penetapan", tanggalPenetapan);
    fd.append("tanggal_pengundangan", tanggalPengundangan);
    fd.append("tanggal_berlaku", tanggalBerlaku);
    fd.append("sumber", sumber.trim());
    fd.append("subject", subject.trim());
    fd.append("status_dokumen", statusDokumen);
    fd.append("tempat_penetapan", tempatPenetapan.trim());

    penetapanPublikasi(
      { draftId: draft.id, formData: fd },
      {
        onSuccess: () => {
          setShowCelebrationModal(true);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
        <h4 className="text-sm font-bold text-emerald-900">
          Tahap 5: Penetapan & Publikasi ke Landing Page Internal
        </h4>
        <p className="mt-1 text-xs text-emerald-700">
          Setelah semua tahapan terpenuhi, lakukan penetapan resmi. Dokumen hukum secara otomatis dipublikasikan ke repositori <strong>Dokumen Hukum Internal</strong> menggunakan berkas draf final yang telah diselaraskan.
        </p>

      </div>

      {isPublished ? (
        <div className="rounded-xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={24} />

          </div>
          <h4 className="mt-3 text-base font-bold text-slate-800">
            Peraturan Ini Telah Ditetapkan & Dipublikasikan
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            Nomor Penetapan: <strong>{draft.nomor_penetapan}</strong> | Terdaftar di Dokumen Hukum Internal (ID #{draft.id_dokumen_hukum_terbit})
          </p>
          <div className="mt-4">
            <a
              href="/admin/dokumen-hukum"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-blue-700"
            >
              Lihat di Menu Dokumen Hukum
              <ArrowRight size={14} />
            </a>

          </div>

        </div>
      ) : (
        <form
          onSubmit={handlePenetapan}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nomor Peraturan Resmi (Penetapan) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={nomorPenetapan}
                onChange={(e) => {
                  setNomorPenetapan(e.target.value);
                  setFormErrors((prev) => ({ ...prev, nomor_penetapan: undefined }));
                }}
                placeholder="Contoh: PER-05/BIN/2026"
                className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm transition focus:outline-none ${formErrors.nomor_penetapan
                    ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
                    : "border-slate-200 focus:border-blue-500"
                  }`}
              />
              {formErrors.nomor_penetapan && (
                <p className="mt-1 text-[11px] text-rose-500 font-medium">
                  {formErrors.nomor_penetapan}
                </p>
              )}

            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tanggal Penetapan <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={tanggalPenetapan}
                onChange={(e) => {
                  setTanggalPenetapan(e.target.value);
                  setFormErrors((prev) => ({ ...prev, tanggal_penetapan: undefined }));
                }}
                className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm transition focus:outline-none ${formErrors.tanggal_penetapan
                    ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
                    : "border-slate-200 focus:border-blue-500"
                  }`}
              />
              {formErrors.tanggal_penetapan && (
                <p className="mt-1 text-[11px] text-rose-500 font-medium">
                  {formErrors.tanggal_penetapan}
                </p>
              )}

            </div>

          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Tempat Penetapan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={tempatPenetapan}
              onChange={(e) => {
                setTempatPenetapan(e.target.value);
                setFormErrors((prev) => ({ ...prev, tempat_penetapan: undefined }));
              }}
              placeholder="Contoh: Jakarta"
              className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm transition focus:outline-none ${formErrors.tempat_penetapan
                  ? "border-rose-400 bg-rose-50/30 focus:border-rose-500"
                  : "border-slate-200 focus:border-blue-500"
                }`}
            />
            {formErrors.tempat_penetapan && (
              <p className="mt-1 text-[11px] text-rose-500 font-medium">
                {formErrors.tempat_penetapan}
              </p>
            )}

          </div>

          {/* Detail Penetapan (Tanggal Berlaku, Sumber, Subject, Status Dokumen) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tanggal Berlaku <span className="text-rose-500">*</span>
              </label>
              <FormDatePicker
                value={tanggalBerlaku}
                onChange={(val: string) => setTanggalBerlaku(val)}
                placeholder="Pilih tanggal berlaku..."
              />

            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Sumber
              </label>
              <input
                type="text"
                value={sumber}
                onChange={(e) => setSumber(e.target.value)}
                placeholder="Masukkan sumber"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />

            </div>

            <div>
              <FormSelectSearch
                label="Subject"
                placeholder="Pilih subject..."
                value={subject}
                options={apiSubject && apiSubject.length > 0 ? apiSubject : []}
                onSearchApi={(q) => fetchMasterOptions("subject", q)}
                onChange={(val) => setSubject(val)}
              />

            </div>

            <div>
              <FormSelectSearch
                label="Status Dokumen"
                placeholder="Pilih status..."
                value={statusDokumen}
                options={
                  apiStatus && apiStatus.length > 0
                    ? apiStatus
                    : [
                      { value: "Berlaku", label: "Berlaku" },
                      { value: "Tidak Berlaku", label: "Tidak Berlaku" },
                      { value: "Dicabut", label: "Dicabut" },
                      { value: "Diubah", label: "Diubah" },
                    ]
                }
                onSearchApi={(q) => fetchMasterOptions("status", q)}
                onChange={(val) => setStatusDokumen(val)}
              />

            </div>

          </div>

          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
            >
              <FileCheck size={16} />
              {isPending ? "Memproses Penetapan..." : "Tetapkan & Publikasikan ke Internal"}
            </button>

          </div>
        </form>
      )}
      <PenetapanCelebrationModal
        open={showCelebrationModal}
        judul={draft.judul}
        nomorResmi={draft.nomor_rancangan || "-"}
        onClose={() => {
          setShowCelebrationModal(false);
          onClose();
        }}
      />
    </div>
  );
}

