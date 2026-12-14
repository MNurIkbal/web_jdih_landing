"use client";

import {
  useState,
  useRef,
  useCallback,
  useEffect,
  type CSSProperties,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { LoginHook, SessionHook } from "@/feature/web";

type Status = "idle" | "loading" | "success";

interface LoginSlide {
  image: string;
  alt: string;
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
}

const LOGIN_SLIDES: LoginSlide[] = [
  {
    image: "/images/login-3d-illustration.jpg",
    alt: "Ilustrasi 3D Pusat Dokumentasi dan Informasi Hukum JDIH",
    badge: "Portal Legislasi JDIH",
    titlePrefix: "Pusat Dokumentasi",
    titleHighlight: "Informasi Hukum",
    description:
      "Akses, kelola, dan temukan produk hukum, peraturan, serta keputusan secara terintegrasi dalam satu portal resmi.",
  },
  {
    image: "/images/login-3d-harmonisasi.jpg",
    alt: "Ilustrasi 3D Harmonisasi dan Telaah Dokumen Hukum",
    badge: "Harmonisasi Dokumen Hukum",
    titlePrefix: "Telaah & Harmonisasi",
    titleHighlight: "Rancangan Peraturan",
    description:
      "Alur pengajuan, penelaahan, dan persetujuan dokumen hukum yang terstruktur, akurat, dan terpantau secara real-time.",
  },
  {
    image: "/images/login-3d-arsip.jpg",
    alt: "Ilustrasi 3D Repositori Arsip Digital Terenkripsi",
    badge: "Keamanan & Arsip Digital",
    titlePrefix: "Repositori Digital",
    titleHighlight: "Terenkripsi & Aman",
    description:
      "Penyimpanan dan pencarian arsip produk hukum secara instan dengan perlindungan autentikasi serta hak akses berlapis.",
  },
];

interface CursorPos {
  x: number;
  y: number;
}

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const [errors, setErrors] = useState<FormErrors>({});

  const [pos, setPos] = useState<CursorPos>({
    x: 50,
    y: 50,
  });

  const [checkingSession, setCheckingSession] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isSliderPaused, setIsSliderPaused] = useState(false);

  const leftPanelRef = useRef<HTMLDivElement>(null);

  const loginMutation = LoginHook();
  const sessionQuery = SessionHook();

  useEffect(() => {
    if (isSliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % LOGIN_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isSliderPaused]);

  const handlePrevSlide = () => {
    setActiveSlide(
      (prev) => (prev - 1 + LOGIN_SLIDES.length) % LOGIN_SLIDES.length
    );
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % LOGIN_SLIDES.length);
  };

  const currentSlide = LOGIN_SLIDES[activeSlide];

  useEffect(() => {
    if (sessionQuery.isLoading) {
      return;
    }

    if (sessionQuery.data?.success && sessionQuery.data?.data) {
      router.replace("/admin/dashboard");
      return;
    }

    setCheckingSession(false);
  }, [sessionQuery.isLoading, sessionQuery.data, router]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = leftPanelRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setPos({ x, y });
  }, []);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      newErrors.email = "Email wajib diisi";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        newErrors.email = "Format email tidak valid";
      }
    }

    if (!password) {
      newErrors.password = "Password wajib diisi";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loginMutation.isPending || status === "success") {
      return;
    }

    setErrors({});
    const isValid = validateForm();

    if (!isValid) {
      setStatus("idle");
      return;
    }

    try {
      setStatus("loading");

      const cleanEmail = email.trim();

      await loginMutation.mutateAsync({
        email: cleanEmail,
        password,
        remember,
      });

      setErrors({});
      setStatus("success");

      setTimeout(() => {
        router.replace("/admin/dashboard");
        router.refresh();
      }, 500);
    } catch (error: any) {
      setStatus("idle");

      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Email atau password salah";

      if (
        error?.response?.status === 401 ||
        message === "Email atau password salah"
      ) {
        setErrors({
          general: "Email atau password salah",
        });
        return;
      }

      setErrors({
        general: "Terjadi kesalahan pada server. Silakan coba lagi.",
      });
    }
  };

  if (checkingSession || sessionQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08182E]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-sky-400" />
          <p className="text-sm text-slate-300">Memeriksa sesi pengguna...</p>
        </div>
      </div>
    );
  }

  const BLUE = "#1358A8";
  const BLUE_DARK = "#0D3B73";
  const TEXT = "#0F172A";
  const MUTED = "#64748B";
  const GOLD = "#C9A15A";
  const BORDER = "#E2E8F0";
  const ERROR = "#DC2626";

  const fieldWrap = (focused: boolean, hasError: boolean): CSSProperties => ({
    borderColor: hasError ? ERROR : focused ? BLUE : BORDER,
    boxShadow: hasError
      ? "0 0 0 4px rgba(220,38,38,0.08)"
      : focused
        ? "0 0 0 4px rgba(19,88,168,0.10)"
        : "0 1px 2px rgba(15,23,42,0.03)",
    background: focused ? "#FFFFFF" : "#F8FAFC",
  });

  return (
    <div className="relative grid min-h-screen w-full overflow-hidden bg-[#08182E] lg:grid-cols-[1fr_470px] xl:grid-cols-[1fr_520px]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

        .jdih-sans {
          font-family: 'Inter', sans-serif;
        }

        .jdih-heading {
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        @keyframes jdih-fade-up {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes jdih-float-3d {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes jdih-pop {
          0% {
            transform: scale(0.75);
            opacity: 0;
          }
          60% {
            transform: scale(1.06);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .jdih-in {
          opacity: 0;
          animation: jdih-fade-up 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .jdih-float-3d {
          animation: jdih-float-3d 6s ease-in-out infinite;
        }

        .jdih-input {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: #0F172A;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
        }

        .jdih-input::placeholder {
          color: #94A3B8;
        }

        @media (prefers-reduced-motion: reduce) {
          .jdih-in,
          .jdih-float-3d {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* LEFT SIDE: Immersive 3D Illustration Slider & Branding Showcase */}
      <section
        ref={leftPanelRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsSliderPaused(true)}
        onMouseLeave={() => setIsSliderPaused(false)}
        className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#071529] via-[#091D38] to-[#061224] px-10 py-9 text-white lg:flex xl:px-16 xl:py-11"
      >
        {/* Ambient Lighting & Subtle Grid */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(29,112,216,0.22), transparent 70%)",
            }}
          />
          <div
            className="absolute -bottom-32 right-8 h-[420px] w-[420px] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(201,161,90,0.14), transparent 70%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(520px circle at ${pos.x}% ${pos.y}%, rgba(56,189,248,0.08), transparent 65%)`,
              transition: "background 0.3s ease-out",
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.18]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(148,163,184,0.45) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />
        </div>

        {/* Top Branding Bar */}
        <div
          className="jdih-in relative z-10 flex items-center justify-between"
          style={{ animationDelay: "0.05s" }}
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/25 to-amber-500/15 p-2 shadow-lg shadow-black/30 ring-1 ring-white/15 backdrop-blur-md">
              <Image
                src="/images/log.png"
                alt="Logo JDIH BIN"
                width={38}
                height={38}
                className="object-contain drop-shadow"
                priority
              />
            </div>
            <div>
              <div className="jdih-heading flex items-center gap-1.5 text-xl font-extrabold tracking-tight text-white">
                JDIH <span className="font-black text-amber-400">BIN</span>
              </div>
              <div className="jdih-sans text-[10.5px] font-medium uppercase tracking-[0.18em] text-slate-300/80">
                Jaringan Dokumentasi & Informasi Hukum
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium text-sky-200/90 backdrop-blur-md">
            <ShieldCheck size={14} className="text-amber-400" />
            <span>Sistem Terenkripsi</span>
          </div>
        </div>

        {/* Center 3D Illustration Slider + Caption */}
        <div className="relative z-10 my-auto flex flex-col items-center text-center">
          {/* 3D Slider Stage */}
          <div
            className="jdih-in relative w-full max-w-[540px]"
            style={{ animationDelay: "0.12s" }}
          >
            {/* Soft Glow Behind 3D Render */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(37,99,235,0.3) 0%, rgba(201,161,90,0.12) 55%, transparent 75%)",
              }}
            />

            <div className="jdih-float-3d relative mx-auto aspect-[4/3] w-full overflow-hidden">
              {LOGIN_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <div
                    key={slide.image}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-all duration-700 ease-out ${
                      isActive
                        ? "scale-100 opacity-100"
                        : "pointer-events-none scale-95 opacity-0"
                    }`}
                  >
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      priority={idx === 0}
                      sizes="(min-width: 1280px) 540px, 46vw"
                      className="object-contain"
                      style={{
                        maskImage:
                          "radial-gradient(ellipse 76% 74% at 50% 50%, black 48%, transparent 95%)",
                        WebkitMaskImage:
                          "radial-gradient(ellipse 76% 74% at 50% 50%, black 48%, transparent 95%)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Slide Badge & Copywriting */}
          <div
            key={activeSlide}
            className="jdih-in mt-3 max-w-xl"
            style={{ animationDelay: "0.02s" }}
          >
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-300/95 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {currentSlide.badge}
            </div>

            <h2 className="jdih-heading text-3xl font-extrabold leading-[1.18] tracking-tight text-white xl:text-[38px]">
              {currentSlide.titlePrefix}{" "}
              <span className="bg-gradient-to-r from-sky-300 via-blue-200 to-amber-300 bg-clip-text text-transparent">
                {currentSlide.titleHighlight}
              </span>
            </h2>
            <p className="jdih-sans mx-auto mt-3 min-h-[46px] max-w-lg text-[14px] leading-relaxed text-slate-300/85">
              {currentSlide.description}
            </p>
          </div>

          {/* Slider Controls: Prev / Dots / Next */}
          <div className="mt-6 flex items-center gap-4">
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Slide sebelumnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 hover:text-white active:scale-95"
            >
              <ChevronLeft size={16} />
            </button>

            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Pilih slide ilustrasi"
            >
              {LOGIN_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={slide.image}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1}: ${slide.badge}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-9 bg-gradient-to-r from-amber-400 to-sky-400 shadow-[0_0_12px_rgba(251,191,36,0.45)]"
                        : "w-2 bg-white/25 hover:bg-white/50"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Slide berikutnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 hover:text-white active:scale-95"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Bottom Tagline Bar */}
        <div
          className="jdih-in relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-slate-400"
          style={{ animationDelay: "0.28s" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="h-px w-8"
              style={{ background: GOLD }}
            />
            <span className="jdih-sans font-medium uppercase tracking-[0.16em] text-slate-300/80">
              Dokumentasi • Regulasi • Informasi Hukum
            </span>
          </div>
          <span className="jdih-sans font-medium text-slate-400">
            Badan Intelijen Negara
          </span>
        </div>
      </section>

      {/* RIGHT SIDE: Flush-Right Full-Height Login Card */}
      <aside className="relative z-20 flex min-h-screen w-full flex-col justify-between bg-white px-6 py-8 shadow-[-24px_0_60px_rgba(2,8,23,0.38)] sm:px-12 lg:rounded-l-[32px] lg:px-11 lg:py-10 xl:px-14">
        {/* Mobile Brand Header */}
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-5 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0D3B73] to-[#1358A8] p-1.5 shadow-md shadow-blue-900/20">
              <Image
                src="/images/log.png"
                alt="Logo JDIH BIN"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <div className="jdih-heading text-lg font-extrabold tracking-tight text-slate-900">
                JDIH <span className="text-amber-600">BIN</span>
              </div>
              <div className="jdih-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Portal Informasi Hukum
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
            <ShieldCheck size={12} />
            Aman
          </span>
        </div>

        {/* Desktop Subtle Top Indicator */}
        <div className="hidden items-center justify-end lg:flex">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Portal Admin Internal
          </div>
        </div>

        {/* Centered Login Form */}
        <div className="mx-auto my-auto w-full max-w-[390px] py-4">
          {/* Mobile Mini 3D Slider Banner */}
          <div className="relative mb-6 h-44 w-full overflow-hidden rounded-2xl bg-[#08182E] lg:hidden">
            {LOGIN_SLIDES.map((slide, idx) => (
              <Image
                key={slide.image}
                src={slide.image}
                alt={slide.alt}
                fill
                className={`object-cover object-center transition-opacity duration-700 ${
                  idx === activeSlide ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08182E]/90 via-[#08182E]/20 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  {currentSlide.badge}
                </p>
                <p className="jdih-heading text-sm font-bold">
                  {currentSlide.titlePrefix} {currentSlide.titleHighlight}
                </p>
              </div>
              <div className="flex items-center gap-1.5 pb-1">
                {LOGIN_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.image}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeSlide
                        ? "w-5 bg-amber-400"
                        : "w-1.5 bg-white/35"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div
            className="jdih-in mb-7"
            style={{ animationDelay: "0.08s" }}
          >
            <div className="jdih-sans mb-2.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1358A8]">
              <Sparkles size={13} className="text-amber-500" />
              Portal JDIH
            </div>

            <h1
              className="jdih-heading text-[30px] font-extrabold leading-tight tracking-tight"
              style={{ color: TEXT }}
            >
              Selamat Datang
            </h1>

            <p
              className="jdih-sans mt-2 text-[13.5px] leading-relaxed"
              style={{ color: MUTED }}
            >
              Masuk untuk mengakses layanan dan dokumentasi informasi hukum.
            </p>
          </div>

          {errors.general && (
            <div
              className="mb-5 flex items-center gap-3 rounded-xl border px-4 py-3"
              style={{
                borderColor: "#FECACA",
                background: "#FEF2F2",
              }}
            >
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{
                  background: "#FEE2E2",
                  color: ERROR,
                }}
              >
                !
              </div>
              <p
                className="jdih-sans text-[13px] font-medium"
                style={{ color: ERROR }}
              >
                {errors.general}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div
              className="jdih-in mb-5"
              style={{ animationDelay: "0.15s" }}
            >
              <label
                htmlFor="login-email"
                className="jdih-sans mb-2 block text-xs font-semibold"
                style={{ color: TEXT }}
              >
                Alamat Email
              </label>

              <div
                className="flex h-[52px] items-center gap-3 rounded-xl border px-4 transition-all duration-200"
                style={fieldWrap(emailFocused, !!errors.email)}
              >
                <Mail
                  size={17}
                  strokeWidth={1.8}
                  color={
                    errors.email ? ERROR : emailFocused ? BLUE : "#94A3B8"
                  }
                />

                <input
                  id="login-email"
                  type="email"
                  className="jdih-input"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);

                    if (errors.email) {
                      setErrors((prev) => ({
                        ...prev,
                        email: undefined,
                      }));
                    }

                    if (errors.general) {
                      setErrors((prev) => ({
                        ...prev,
                        general: undefined,
                      }));
                    }
                  }}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  placeholder="Masukkan alamat email"
                  autoComplete="email"
                  disabled={loginMutation.isPending}
                />
              </div>

              {errors.email && (
                <p
                  className="jdih-sans mt-1.5 text-xs font-medium"
                  style={{ color: ERROR }}
                >
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div
              className="jdih-in mb-4"
              style={{ animationDelay: "0.2s" }}
            >
              <label
                htmlFor="login-password"
                className="jdih-sans mb-2 block text-xs font-semibold"
                style={{ color: TEXT }}
              >
                Kata Sandi
              </label>

              <div
                className="flex h-[52px] items-center gap-3 rounded-xl border px-4 transition-all duration-200"
                style={fieldWrap(passwordFocused, !!errors.password)}
              >
                <Lock
                  size={17}
                  strokeWidth={1.8}
                  color={
                    errors.password
                      ? ERROR
                      : passwordFocused
                        ? BLUE
                        : "#94A3B8"
                  }
                />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="jdih-input"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);

                    if (errors.password) {
                      setErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                    }

                    if (errors.general) {
                      setErrors((prev) => ({
                        ...prev,
                        general: undefined,
                      }));
                    }
                  }}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  disabled={loginMutation.isPending}
                />

                <button
                  type="button"
                  disabled={loginMutation.isPending}
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="shrink-0 cursor-pointer border-0 bg-transparent p-1 text-slate-400 transition-colors hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {errors.password && (
                <p
                  className="jdih-sans mt-1.5 text-xs font-medium"
                  style={{ color: ERROR }}
                >
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me */}
            <div
              className="jdih-in mb-6 flex items-center justify-between"
              style={{ animationDelay: "0.24s" }}
            >
              <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  disabled={loginMutation.isPending}
                  className="h-4 w-4 rounded border-slate-300 text-[#1358A8] focus:ring-[#1358A8]"
                />
                <span className="jdih-sans text-xs font-medium text-slate-600">
                  Ingat sesi saya
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loginMutation.isPending || status === "success"}
              className="jdih-sans group jdih-in relative flex h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl border-0 text-sm font-semibold text-white transition-all duration-300 hover:brightness-110 active:scale-[0.99]"
              style={{
                background:
                  status === "success"
                    ? "#16A37A"
                    : `linear-gradient(105deg, ${BLUE_DARK}, ${BLUE})`,
                boxShadow:
                  status === "idle"
                    ? "0 12px 26px rgba(13,59,115,0.24)"
                    : "none",
                cursor:
                  loginMutation.isPending || status === "success"
                    ? "default"
                    : "pointer",
                animationDelay: "0.28s",
              }}
            >
              {status === "idle" && (
                <>
                  Masuk ke Portal
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </>
              )}

              {status === "loading" && (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Memproses...
                </>
              )}

              {status === "success" && (
                <span
                  className="flex items-center gap-2"
                  style={{ animation: "jdih-pop 0.4s ease" }}
                >
                  <Check size={17} strokeWidth={3} />
                  Berhasil
                </span>
              )}
            </button>
          </form>
        </div>

        {/* Bottom Footer */}
        <div
          className="jdih-in border-t border-slate-100 pt-5 text-center"
          style={{ animationDelay: "0.34s" }}
        >
          <p className="jdih-sans text-[11px] leading-5 text-slate-400">
            Akses terbatas untuk pengguna yang telah terdaftar pada sistem JDIH.
          </p>

          <div className="mt-2.5 flex items-center justify-center gap-2">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: GOLD }}
            />
            <span className="jdih-sans text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Jaringan Dokumentasi & Informasi Hukum
            </span>
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: BLUE }}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
