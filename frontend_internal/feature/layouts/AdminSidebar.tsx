"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ShieldCheck, Scale, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { JDIH_MENU_ITEMS, HDH_MENU_ITEMS, filterMenuItemsByRole } from "./adminMenu";
import { useAdminLayout } from "./AdminLayoutContext";
import { SessionHook } from "../web";

interface AdminSidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export default function AdminSidebar({
  open = false,
  onClose,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { menuMode, activeModule, setActiveModule, isSwitchingModule, switchingTarget, sidebarCollapsed: isCollapsed, setSidebarCollapsed: setIsCollapsed } = useAdminLayout();
  const sessionHooks = SessionHook();
  const userRole = sessionHooks?.data?.data?.role || "superadmin";
  const isSuperadmin = userRole.toLowerCase() === "superadmin";

  // Jika mode "navbar" aktif, sidebar disembunyikan/ditiadakan
  if (menuMode === "navbar") {
    return null;
  }

  // Pilih daftar menu berdasarkan modul aktif & hak akses role
  const rawMenuItems = activeModule === "HDH" ? HDH_MENU_ITEMS : JDIH_MENU_ITEMS;
  const currentMenuItems = filterMenuItemsByRole(rawMenuItems, userRole);

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50
          flex h-screen flex-col
          border-r border-slate-800
          bg-[#0B1220] text-white
          transition-all duration-300
          lg:translate-x-0
          ${isCollapsed ? "w-[78px]" : "w-[264px]"}
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
        style={{
          fontFamily:
            "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        {/* Background Image + Color Blend Overlay */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <Image
            src="/images/hero.png"
            alt="Sidebar Background"
            fill
            priority
            className="object-cover object-center opacity-35 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/80 via-[#0B1220]/70 to-[#060B14]/90" />
        </div>

        {/* Top Header Logo */}
        <div
          className={`flex h-[70px] shrink-0 items-center border-b border-slate-800/80 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/admin/dashboard"
            onClick={onClose}
            className="flex items-center gap-3 group min-w-0"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 p-1.5 ring-1 ring-slate-700/80 transition group-hover:ring-amber-400/60">
              <Image src="/images/log.png" alt="logo" height={40} width={40} className="object-contain" />
            </div>

            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-[16px] font-bold tracking-tight text-white flex items-center gap-1.5">
                  {activeModule === "HDH" ? (
                    <>
                      HDH <span className="text-amber-400">BIN</span>
                    </>
                  ) : (
                    <>
                      JDIH <span className="text-amber-400">BIN</span>
                    </>
                  )}
                </div>
                <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 truncate">
                  {activeModule === "HDH" ? "Harmonisasi Dokumen" : "Portal Legislasi"}
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav
          className={`mt-3 flex-1 overflow-y-auto overflow-x-hidden pb-6 custom-scrollbar transition-all duration-300 ${
            isCollapsed ? "px-2.5" : "px-3.5"
          } ${
            isSwitchingModule
              ? "opacity-30 translate-y-2 filter blur-[1px] pointer-events-none"
              : "opacity-100 translate-y-0 filter blur-0"
          }`}
        >
          {!isCollapsed && (
            <div className="mb-2 px-3 flex items-center justify-between transition-colors duration-300">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400/90 flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                    activeModule === "HDH" ? "bg-amber-400" : "bg-blue-400"
                  }`}
                />
                Menu Navigasi
              </span>
            </div>
          )}

          <div className="space-y-1">
            {currentMenuItems.map((item, index) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  style={{
                    animationDelay: `${index * 40}ms`,
                  }}
                  className={`
                    group relative flex items-center
                    rounded-xl py-2.5
                    text-[13.5px] font-medium
                    transition-all duration-200
                    ${isCollapsed ? "justify-center px-0" : "gap-3 px-3"}
                    ${
                      active
                        ? "bg-blue-600 text-white font-semibold shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }
                  `}
                >
                  {active && (
                    <span className="absolute top-0 left-3 right-3 h-0.5 rounded-b-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                  )}

                  <span
                    className={`
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-lg
                      transition-all duration-200
                      ${
                        active
                          ? "bg-white/20 text-white"
                          : "text-slate-400 group-hover:bg-white/10 group-hover:text-amber-300"
                      }
                    `}
                  >
                    <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                  </span>

                  {!isCollapsed && (
                    <span className="truncate tracking-wide">
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer Info Badge + Collapse Toggle */}
        <div className=" border-slate-800/80 p-3 space-y-2">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev: boolean) => !prev)}
            title={isCollapsed ? "Perbesar Sidebar" : "Perkecil Sidebar"}
            className="hidden lg:flex h-8 w-8 mx-auto items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
          >
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          <div
            className={`flex items-center rounded-xl bg-white/5 py-2.5 ring-1 ring-white/10 ${
              isCollapsed ? "justify-center px-0" : "gap-3 px-3"
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
              <ShieldCheck size={16} />
            </div>

            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-slate-200">
                  Portal JDIH
                </p>
                <p className="truncate text-[9.5px] text-slate-400">
                  Badan Intelijen Negara
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
