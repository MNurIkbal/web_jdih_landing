"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  Info,
  X,
} from "lucide-react";

interface ToastProps {
  open: boolean;
  type?: "success" | "error" | "info";
  title?: string;
  message: string;
  duration?: number;
  onClose: () => void;
}

export default function Toast({
  open,
  type = "success",
  title,
  message,
  duration = 2000,
  onClose,
}: ToastProps) {
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open) return null;

  const config = {
    success: {
      icon: CheckCircle2,
      iconClass: "text-emerald-600",
      bgClass: "bg-emerald-100/80 ring-1 ring-emerald-200",
      titleClass: "text-emerald-900",
      borderClass: "border-emerald-200/90",
      accentClass: "bg-emerald-500",
    },
    error: {
      icon: XCircle,
      iconClass: "text-rose-600",
      bgClass: "bg-rose-100/80 ring-1 ring-rose-200",
      titleClass: "text-rose-900",
      borderClass: "border-rose-200/90",
      accentClass: "bg-rose-500",
    },
    info: {
      icon: Info,
      iconClass: "text-blue-600",
      bgClass: "bg-blue-100/80 ring-1 ring-blue-200",
      titleClass: "text-blue-900",
      borderClass: "border-blue-200/90",
      accentClass: "bg-blue-500",
    },
  };

  const current = config[type];
  const Icon = current.icon;

  return (
    <div
      className="
        fixed
        right-5
        top-5
        z-[9999]
        w-[360px]
        animate-in
        slide-in-from-right-5
        fade-in
        duration-300
      "
    >
      <div
        className={`relative overflow-hidden flex items-start gap-3.5 rounded-2xl border ${current.borderClass} bg-white/95 backdrop-blur-md p-4 shadow-[0_18px_45px_rgba(15,23,42,0.16)]`}
      >
        <span className={`absolute left-0 top-0 bottom-0 w-1 ${current.accentClass}`} />
        <div
          className={`
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            rounded-xl
            ${current.bgClass}
          `}
        >
          <Icon
            size={20}
            className={current.iconClass}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`
              text-sm
              font-bold
              ${current.titleClass}
            `}
          >
            {title ?? "Notifikasi"}
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            {message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="
            flex
            h-7
            w-7
            shrink-0
            items-center
            justify-center
            rounded-lg
            text-slate-400
            transition
            hover:bg-slate-100
            hover:text-slate-600
          "
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
