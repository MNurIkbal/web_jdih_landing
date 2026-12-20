// "use client";

// import { useEffect, useRef, useState } from "react";
// import { usePathname } from "next/navigation";
// import Image from "next/image";
// import Link from "next/link";
// import {
//   Search,
//   Menu,
//   X,
//   ChevronDown,
// } from "lucide-react";
// import { SearchModal } from "./search-modal";

// type NavChild = {
//   href: string;
//   label: string;
// };

// type NavItem = {
//   href: string;
//   label: string;
//   children?: NavChild[];
// };

// const NAV_ITEMS: NavItem[] = [
//   {
//     href: "/",
//     label: "Beranda",
//   },
//   {
//     href: "#",
//     label: "Tentang JDIH",
//     children: [
//       {
//         href: "/struktur-organisasi",
//         label: "Struktur Organisasi",
//       },
//       {
//         href: "/tentang",
//         label: "Tentang JDIH",
//       },
//       {
//         href: "/sejarah",
//         label: "Sejarah",
//       },
//       {
//         href: "/dasar-hukum",
//         label: "Dasar Hukum",
//       },
//       {
//         href: "/jdih-perwakilan",
//         label: "JDIH Perwakilan",
//       },
//     ],
//   },
//   {
//     href: "/dokumen-hukum",
//     label: "Dokumen  Hukum",
//   },
//   {
//     href: "/galeri",
//     label: "Galeri",
//   },
//   {
//     href: "/kontak",
//     label: "Kontak",
//   },
//   {
//     href: "/chat",
//     label: "LARAS",
//   },
// ];

// function isPathActive(
//   pathname: string,
//   href: string
// ) {
//   if (!href || href === "#") {
//     return false;
//   }

//   if (href === "/") {
//     return pathname === "/";
//   }

//   return (
//     pathname === href ||
//     pathname.startsWith(`${href}/`)
//   );
// }

// export function Navbar() {
//   const pathname = usePathname();

//   const [searchOpen, setSearchOpen] =
//     useState(false);

//   const [mobileOpen, setMobileOpen] =
//     useState(false);

//   const [mobileSubOpen, setMobileSubOpen] =
//     useState<string | null>(null);

//   const [openDropdown, setOpenDropdown] =
//     useState<string | null>(null);

//   const [scrolled, setScrolled] =
//     useState(false);

//   const closeTimer =
//     useRef<ReturnType<typeof setTimeout> | null>(
//       null
//     );

//   /*
//    * =========================================================
//    * SCROLL HEADER
//    * =========================================================
//    */

//   useEffect(() => {
//     const handleScroll = () => {
//       setScrolled(window.scrollY > 24);
//     };

//     handleScroll();

//     window.addEventListener(
//       "scroll",
//       handleScroll,
//       {
//         passive: true,
//       }
//     );

//     return () => {
//       window.removeEventListener(
//         "scroll",
//         handleScroll
//       );
//     };
//   }, []);

//   /*
//    * =========================================================
//    * TUTUP MOBILE SAAT PINDAH HALAMAN
//    * =========================================================
//    */

//   useEffect(() => {
//     setMobileOpen(false);
//   }, [pathname]);

//   /*
//    * =========================================================
//    * CEK CHILD AKTIF
//    * =========================================================
//    */

//   function isChildActive(child: NavChild) {
//     return isPathActive(
//       pathname,
//       child.href
//     );
//   }

//   /*
//    * =========================================================
//    * CEK MENU AKTIF
//    * =========================================================
//    */

//   function isItemActive(item: NavItem) {
//     if (item.children?.length) {
//       return item.children.some((child) =>
//         isChildActive(child)
//       );
//     }

//     return isPathActive(
//       pathname,
//       item.href
//     );
//   }

//   /*
//    * =========================================================
//    * CEK PARENT MEMILIKI CHILD AKTIF
//    * =========================================================
//    */

//   function hasActiveChild(item: NavItem) {
//     if (!item.children?.length) {
//       return false;
//     }

//     return item.children.some((child) =>
//       isChildActive(child)
//     );
//   }

//   /*
//    * =========================================================
//    * BUKA DROPDOWN
//    * =========================================================
//    */

//   function openNow(label: string) {
//     if (closeTimer.current) {
//       clearTimeout(closeTimer.current);
//     }

//     setOpenDropdown(label);
//   }

//   /*
//    * =========================================================
//    * TUTUP DROPDOWN
//    * =========================================================
//    */

//   function closeSoon() {
//     if (closeTimer.current) {
//       clearTimeout(closeTimer.current);
//     }

//     closeTimer.current = setTimeout(() => {
//       setOpenDropdown(null);
//     }, 180);
//   }

//   /*
//    * =========================================================
//    * OTOMATIS BUKA PARENT AKTIF
//    * =========================================================
//    */

//   useEffect(() => {
//     const activeParent =
//       NAV_ITEMS.find((item) =>
//         hasActiveChild(item)
//       );

//     if (activeParent) {
//       setOpenDropdown(
//         activeParent.label
//       );

//       setMobileSubOpen(
//         activeParent.label
//       );
//     } else {
//       setOpenDropdown(null);
//       setMobileSubOpen(null);
//     }
//   }, [pathname]);

//   /*
//    * =========================================================
//    * RENDER
//    * =========================================================
//    */

//   return (
//     <>
//       <header
//         className={[
//           "sticky top-0 z-50",
//           "border-b",
//           "transition-all duration-500",
//           scrolled
//             ? "border-white/10 bg-primary/95 shadow-lg shadow-black/10 backdrop-blur-md"
//             : "border-transparent bg-primary",
//         ].join(" ")}
//       >
//         {/* =================================================
//             HEADER
//             ================================================= */}

//         <div
//           className={[
//             "mx-auto flex max-w-6xl",
//             "items-center justify-between",
//             "px-4 sm:px-6",
//             "transition-all duration-500",
//             scrolled
//               ? "h-16"
//               : "h-24",
//           ].join(" ")}
//         >
//           {/* =================================================
//               LOGO BIN
//               ================================================= */}

//           <Link
//             href="/"
//             className="group flex items-center gap-2.5 sm:gap-3 -translate-x-6 sm:-translate-x-12"
//           >
//             {/* Logo Kiri (logo1.png) */}
//             <span
//               className={[
//                 "relative flex shrink-0",
//                 "items-center justify-center",
//                 "transition-all duration-500",
//                 "group-hover:-translate-y-0.5",
//                 "group-hover:scale-105",
//                 scrolled
//                   ? "h-9 w-28 sm:h-10 sm:w-36"
//                   : "h-11 w-36 sm:h-13 sm:w-48",
//               ].join(" ")}
//             >
//               <Image
//                 src="/images/logo1.png"
//                 alt="Logo JDIH"
//                 width={200}
//                 height={60}
//                 priority
//                 className={[
//                   "relative z-10",
//                   "h-full w-full",
//                   "object-contain",
//                   "transition-all duration-500",
//                   "group-hover:scale-110",
//                 ].join(" ")}
//               />
//             </span>

//             {/* Logo BIN (Kanan) */}
//             <span
//               className={[
//                 "relative flex shrink-0",
//                 "items-center justify-center",
//                 "overflow-hidden",
//                 "transition-all duration-500",
//                 "group-hover:-translate-y-0.5",
//                 "group-hover:scale-105",
//                 scrolled
//                   ? "h-10 w-10 sm:h-11 sm:w-11"
//                   : "h-13 w-13 sm:h-14 sm:w-14",
//               ].join(" ")}
//             >
//               <Image
//                 src="/images/log.png"
//                 alt="Logo BIN"
//                 width={70}
//                 height={70}
//                 priority
//                 className={[
//                   "relative z-10",
//                   "h-full w-full",
//                   "object-contain",
//                   "transition-all duration-500",
//                   "group-hover:scale-110",
//                 ].join(" ")}
//               />

//               {/* Animasi shine */}
//               <span
//                 className={[
//                   "pointer-events-none",
//                   "absolute inset-0 z-20",
//                   "-translate-x-full",
//                   "bg-gradient-to-r",
//                   "from-transparent",
//                   "via-white/30",
//                   "to-transparent",
//                   "transition-transform duration-700",
//                   "group-hover:translate-x-full",
//                 ].join(" ")}
//               />
//             </span>

//             {/* Text Logo: JDIH BIN sejajar di tengah setara logo */}
//             <span className="flex items-center">
//               <span
//                 className={[
//                   "font-bold",
//                   "tracking-wide",
//                   "leading-none",
//                   "text-primary-foreground",
//                   "transition-all duration-500",
//                   scrolled
//                     ? "text-[16px] sm:text-[18px]"
//                     : "text-[20px] sm:text-[22px]",
//                 ].join(" ")}
//               >
//                 <span>JDIH</span>{" "}
//                 <span className="text-accent">BIN</span>
//               </span>
//             </span>
//           </Link>

//           {/* =================================================
//               DESKTOP NAVIGATION
//               ================================================= */}

//           <nav className="hidden h-full items-stretch gap-1 md:flex">
//             {NAV_ITEMS.map((item) => {
//               const active =
//                 isItemActive(item);

//               const hasChildren =
//                 !!item.children?.length;

//               const isOpen =
//                 openDropdown ===
//                 item.label;

//               const parentHasActiveChild =
//                 hasActiveChild(item);

//               return (
//                 <div
//                   key={item.label}
//                   className="relative flex h-full items-center"
//                   onMouseEnter={() => {
//                     if (hasChildren) {
//                       openNow(item.label);
//                     }
//                   }}
//                   onMouseLeave={() => {
//                     if (hasChildren) {
//                       closeSoon();
//                     }
//                   }}
//                 >
//                   {/* MENU UTAMA */}

//                   <Link
//                     href={
//                       hasChildren
//                         ? "#"
//                         : item.href
//                     }
//                     onClick={(event) => {
//                       if (hasChildren) {
//                         event.preventDefault();

//                         setOpenDropdown(
//                           isOpen
//                             ? null
//                             : item.label
//                         );
//                       }
//                     }}
//                     className={[
//                       "group relative flex",
//                       "items-center gap-1",
//                       "rounded-lg px-4 py-2.5",
//                       "text-sm font-medium",
//                       "transition-all duration-300",
//                       active
//                         ? "bg-white/10 text-primary-foreground ring-1 ring-white/15"
//                         : "text-primary-foreground/65 hover:bg-white/5 hover:text-primary-foreground",
//                     ].join(" ")}
//                   >
//                     <span className="relative z-10">
//                       {item.label}
//                     </span>

//                     {hasChildren && (
//                       <ChevronDown
//                         className={[
//                           "relative z-10",
//                           "h-3.5 w-3.5",
//                           "transition-transform duration-300",
//                           isOpen
//                             ? "rotate-180"
//                             : "",
//                         ].join(" ")}
//                       />
//                     )}

//                     {/* GARIS ACTIVE */}

//                     <span
//                       className={[
//                         "absolute inset-x-4",
//                         "-bottom-[1px]",
//                         "h-[2px]",
//                         "rounded-full",
//                         "bg-accent",
//                         "transition-transform duration-300",
//                         active
//                           ? "scale-x-100"
//                           : "scale-x-0 group-hover:scale-x-100",
//                       ].join(" ")}
//                     />
//                   </Link>

//                   {/* =================================================
//                       DROPDOWN
//                       ================================================= */}

//                   {hasChildren && (
//                     <div
//                       className={[
//                         "absolute left-1/2 top-full",
//                         "z-50 w-72",
//                         "-translate-x-1/2",
//                         "transition-all duration-300",
//                         isOpen
//                           ? "pointer-events-auto translate-y-0 opacity-100"
//                           : "pointer-events-none -translate-y-2 opacity-0",
//                       ].join(" ")}
//                     >
//                       <div
//                         className={[
//                           "overflow-hidden",
//                           "rounded-b-xl",
//                           "border border-white/10",
//                           "bg-primary",
//                           "shadow-2xl",
//                           "shadow-black/40",
//                         ].join(" ")}
//                       >
//                         {/* Garis aksen */}

//                         <div
//                           className={[
//                             "h-[2px]",
//                             "w-full",
//                             "bg-gradient-to-r",
//                             "from-transparent",
//                             "via-accent",
//                             "to-transparent",
//                           ].join(" ")}
//                         />

//                         <div className="p-2">
//                           {item.children!.map(
//                             (
//                               child,
//                               index
//                             ) => {
//                               const childActive =
//                                 isChildActive(
//                                   child
//                                 );

//                               return (
//                                 <Link
//                                   key={
//                                     child.label
//                                   }
//                                   href={
//                                     child.href
//                                   }
//                                   onClick={() => {
//                                     setOpenDropdown(
//                                       null
//                                     );
//                                   }}
//                                   className={[
//                                     "group/item",
//                                     "relative flex",
//                                     "items-center",
//                                     "overflow-hidden",
//                                     "rounded-lg",
//                                     "px-3 py-3",
//                                     "text-sm font-medium",
//                                     "transition-all duration-300",
//                                     childActive
//                                       ? "bg-white/10 text-primary-foreground"
//                                       : "text-primary-foreground/70 hover:bg-white/5 hover:text-primary-foreground",
//                                   ].join(
//                                     " "
//                                   )}
//                                   style={{
//                                     transitionDelay:
//                                       isOpen
//                                         ? `${index * 45}ms`
//                                         : "0ms",
//                                   }}
//                                 >
//                                   {/* Background animasi */}

//                                   <span
//                                     className={[
//                                       "absolute inset-0",
//                                       "origin-left",
//                                       "scale-x-0",
//                                       "bg-white/[0.04]",
//                                       "transition-transform duration-300",
//                                       "group-hover/item:scale-x-100",
//                                     ].join(
//                                       " "
//                                     )}
//                                   />

//                                   {/* Active bar */}

//                                   <span
//                                     className={[
//                                       "absolute left-0",
//                                       "inset-y-2",
//                                       "w-[3px]",
//                                       "rounded-r-full",
//                                       "bg-accent",
//                                       "transition-transform duration-300",
//                                       childActive
//                                         ? "scale-y-100"
//                                         : "scale-y-0 group-hover/item:scale-y-100",
//                                     ].join(
//                                       " "
//                                     )}
//                                   />

//                                   {/* Arrow */}

//                                   <span
//                                     className={[
//                                       "relative z-10",
//                                       "mr-2",
//                                       "text-accent",
//                                       "opacity-0",
//                                       "-translate-x-2",
//                                       "transition-all duration-300",
//                                       "group-hover/item:translate-x-0",
//                                       "group-hover/item:opacity-100",
//                                       childActive
//                                         ? "translate-x-0 opacity-100"
//                                         : "",
//                                     ].join(
//                                       " "
//                                     )}
//                                   >
//                                     →
//                                   </span>

//                                   {/* Text */}

//                                   <span
//                                     className={[
//                                       "relative z-10",
//                                       "transition-transform duration-300",
//                                       "group-hover/item:translate-x-1",
//                                       childActive
//                                         ? "font-semibold text-primary-foreground"
//                                         : "",
//                                     ].join(
//                                       " "
//                                     )}
//                                   >
//                                     {
//                                       child.label
//                                     }
//                                   </span>
//                                 </Link>
//                               );
//                             }
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </nav>
//           <div className="flex items-center gap-2">

//             <button
//               type="button"
//               onClick={() =>
//                 setMobileOpen(
//                   (value) => !value
//                 )
//               }
//               aria-label={
//                 mobileOpen
//                   ? "Tutup menu"
//                   : "Buka menu"
//               }
//               className={[
//                 "flex md:hidden",
//                 "h-10 w-10",
//                 "items-center justify-center",
//                 "rounded-lg",
//                 "text-primary-foreground",
//                 "transition-all duration-200",
//                 "hover:bg-white/10",
//                 "hover:scale-105",
//               ].join(" ")}
//             >
//               {mobileOpen ? (
//                 <X className="h-5 w-5" />
//               ) : (
//                 <Menu className="h-5 w-5" />
//               )}
//             </button>
//           </div>
//         </div>

//         {/* =================================================
//             MOBILE NAVIGATION
//             ================================================= */}

//         <nav
//           className={[
//             "overflow-hidden",
//             "border-t border-white/10",
//             "bg-primary",
//             "transition-all duration-300",
//             "md:hidden",
//             mobileOpen
//               ? "max-h-[800px] opacity-100"
//               : "max-h-0 opacity-0",
//           ].join(" ")}
//         >
//           <div className="flex flex-col gap-1 px-4 py-3">
//             {NAV_ITEMS.map((item) => {
//               const active =
//                 isItemActive(item);

//               const hasChildren =
//                 !!item.children?.length;

//               const subOpen =
//                 mobileSubOpen ===
//                 item.label;

//               return (
//                 <div
//                   key={item.label}
//                   className="overflow-hidden"
//                 >
//                   <Link
//                     href={
//                       hasChildren
//                         ? "#"
//                         : item.href
//                     }
//                     onClick={(event) => {
//                       if (hasChildren) {
//                         event.preventDefault();

//                         setMobileSubOpen(
//                           subOpen
//                             ? null
//                             : item.label
//                         );

//                         return;
//                       }

//                       setMobileOpen(false);
//                       setMobileSubOpen(null);
//                     }}
//                     className={[
//                       "group relative flex",
//                       "items-center justify-between",
//                       "rounded-lg px-4 py-3",
//                       "text-sm font-medium",
//                       "transition-all duration-300",
//                       active
//                         ? "bg-white/10 text-primary-foreground ring-1 ring-white/15"
//                         : "text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground",
//                     ].join(" ")}
//                   >
//                     <span>
//                       {item.label}
//                     </span>

//                     {hasChildren && (
//                       <ChevronDown
//                         className={[
//                           "h-4 w-4",
//                           "transition-transform duration-300",
//                           subOpen
//                             ? "rotate-180"
//                             : "",
//                         ].join(" ")}
//                       />
//                     )}
//                   </Link>

//                   {/* MOBILE SUBMENU */}

//                   {hasChildren && (
//                     <div
//                       className={[
//                         "grid overflow-hidden",
//                         "transition-all duration-300",
//                         subOpen
//                           ? "grid-rows-[1fr] opacity-100"
//                           : "grid-rows-[0fr] opacity-0",
//                       ].join(" ")}
//                     >
//                       <div className="min-h-0">
//                         <div className="flex flex-col gap-1 py-1 pl-4">
//                           {item.children!.map(
//                             (
//                               child,
//                               index
//                             ) => {
//                               const childActive =
//                                 isChildActive(
//                                   child
//                                 );

//                               return (
//                                 <Link
//                                   key={
//                                     child.label
//                                   }
//                                   href={
//                                     child.href
//                                   }
//                                   onClick={() => {
//                                     setMobileOpen(
//                                       false
//                                     );

//                                     setMobileSubOpen(
//                                       null
//                                     );
//                                   }}
//                                   className={[
//                                     "group/mobile-item",
//                                     "relative flex",
//                                     "items-center",
//                                     "overflow-hidden",
//                                     "rounded-lg",
//                                     "px-4 py-2.5",
//                                     "text-sm",
//                                     "transition-all duration-300",
//                                     childActive
//                                       ? "bg-white/10 font-semibold text-primary-foreground"
//                                       : "text-primary-foreground/70 hover:bg-white/10 hover:text-primary-foreground",
//                                   ].join(
//                                     " "
//                                   )}
//                                   style={{
//                                     transitionDelay:
//                                       subOpen
//                                         ? `${index * 45}ms`
//                                         : "0ms",
//                                   }}
//                                 >
//                                   {/* Active line */}

//                                   <span
//                                     className={[
//                                       "absolute left-0",
//                                       "inset-y-1.5",
//                                       "w-[2px]",
//                                       "rounded-full",
//                                       "bg-accent",
//                                       "transition-transform duration-300",
//                                       childActive
//                                         ? "scale-y-100"
//                                         : "scale-y-0 group-hover/mobile-item:scale-y-100",
//                                     ].join(
//                                       " "
//                                     )}
//                                   />

//                                   {/* Arrow */}

//                                   <span
//                                     className={[
//                                       "mr-2",
//                                       "text-accent",
//                                       "opacity-0",
//                                       "-translate-x-2",
//                                       "transition-all duration-300",
//                                       "group-hover/mobile-item:translate-x-0",
//                                       "group-hover/mobile-item:opacity-100",
//                                       childActive
//                                         ? "translate-x-0 opacity-100"
//                                         : "",
//                                     ].join(
//                                       " "
//                                     )}
//                                   >
//                                     →
//                                   </span>

//                                   <span className="relative z-10 transition-transform duration-300 group-hover/mobile-item:translate-x-1">
//                                     {
//                                       child.label
//                                     }
//                                   </span>
//                                 </Link>
//                               );
//                             }
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </div>
//         </nav>
//       </header>

//     </>
//   );
// }
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Menu,
  X,
  ChevronDown,
  Building2,
  Info,
  History,
  Scale,
  Landmark,
  ArrowRight,
  Sparkles,
  Bot,
  LayoutDashboard,
} from "lucide-react";
import { SessionHook } from "@/feature/web";

type NavChild = {
  href: string;
  label: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
};

type NavItem = {
  href: string;
  label: string;
  children?: NavChild[];
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Beranda",
  },
  {
    href: "#",
    label: "Tentang JDIH",
    children: [
      {
        href: "/tentang",
        label: "Tentang JDIH",
        description: "Profil & tata kelola dokumentasi hukum",
        icon: Info,
      },
      {
        href: "/struktur-organisasi",
        label: "Struktur Organisasi",
        description: "Bagan hierarki & pengelola JDIH BIN",
        icon: Building2,
      },
      {
        href: "/sejarah",
        label: "Sejarah",
        description: "Perjalanan & tonggak sejarah JDIH",
        icon: History,
      },
      {
        href: "/dasar-hukum",
        label: "Dasar Hukum",
        description: "Landasan yuridis pembentukan & operasional",
        icon: Scale,
      },
      {
        href: "/jdih-perwakilan",
        label: "JDIH Perwakilan",
        description: "Jaringan integrasi perwakilan daerah",
        icon: Landmark,
      },
    ],
  },
  {
    href: "/dokumen-hukum",
    label: "Dokumen Hukum",
  },
  {
    href: "/galeri",
    label: "Galeri",
  },
  {
    href: "/kontak",
    label: "Kontak",
  },
  {
    href: "/chat",
    label: "LARAS",
  },
];

function isPathActive(pathname: string, href: string) {
  if (!href || href === "#") {
    return false;
  }

  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const sessionData = SessionHook();
  const sessionUser = sessionData?.data?.data;
  const isLoggedIn = Boolean(sessionUser?.id || sessionUser?.email || sessionUser?.nama);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSubOpen, setMobileSubOpen] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMobileSubOpen(null);
    setOpenDropdown(null);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);

  function isChildActive(child: NavChild) {
    return isPathActive(pathname, child.href);
  }

  function isItemActive(item: NavItem) {
    if (item.children?.length) {
      return item.children.some((child) => isChildActive(child));
    }

    return isPathActive(pathname, item.href);
  }

  function hasActiveChild(item: NavItem) {
    if (!item.children?.length) {
      return false;
    }

    return item.children.some((child) => isChildActive(child));
  }

  function openNow(label: string) {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }

    setOpenDropdown(label);
  }

  function closeSoon() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }

    closeTimer.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 180);
  }

  return (
    <>
      {scrolled && <div className="h-16 w-full shrink-0" aria-hidden="true" />}
      <header
        className={[
          "z-50 w-full border-b",
          "transition-all duration-300",
          scrolled
            ? "fixed top-0 inset-x-0 border-white/10 bg-gradient-to-r from-[#0d3b73]/95 via-[#134887]/95 to-[#b38600]/90 shadow-lg shadow-black/15 backdrop-blur-md"
            : "sticky top-0 border-transparent bg-gradient-to-r from-[#0d3b73] via-[#124580] to-[#b38600]",
        ].join(" ")}
      >
      <div
        className={[
          "relative mx-auto flex w-full max-w-7xl",
          "items-center justify-between",
          "px-3 min-[380px]:px-4 sm:px-6 lg:px-8",
          "transition-all duration-300",
          scrolled ? "h-16" : "h-20 sm:h-24",
        ].join(" ")}
      >
        <Link
          href="/"
          aria-label="Beranda JDIH BIN"
          className={[
            "absolute left-1/2 top-1/2 z-10",
            "-translate-x-1/2 -translate-y-1/2",
            "flex max-w-[calc(100%-56px)] items-center",
            "gap-2.5 sm:gap-3 lg:gap-3.5",
            "transition-all duration-300",
            "lg:static lg:max-w-none lg:translate-x-0 lg:translate-y-0",
          ].join(" ")}
        >
          <span
            className={[
              "relative flex shrink-0 items-center justify-center",
              "transition-all duration-300",
              scrolled
                ? "h-9 w-auto sm:h-10 lg:h-11"
                : "h-11 w-auto sm:h-12 lg:h-14",
            ].join(" ")}
          >
            <Image
              src="/images/logo2.png"
              alt="Logo JDIH"
              width={240}
              height={115}
              priority
              sizes="(max-width: 639px) 140px, (max-width: 1023px) 170px, 200px"
              className="h-full w-auto object-contain select-none"
            />
          </span>

          <span className="hidden shrink-0 items-center sm:flex">
            <span
              className={[
                "whitespace-nowrap font-bold leading-none tracking-wide",
                "text-primary-foreground transition-all duration-300",
                scrolled
                  ? "text-base sm:text-lg lg:text-xl"
                  : "text-lg sm:text-xl lg:text-2xl",
              ].join(" ")}
            >
              <span>JDIH</span>{" "}
              <span className="text-accent">BIN</span>
            </span>
          </span>
        </Link>

        <nav className="hidden h-full items-stretch gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item);
            const hasChildren = Boolean(item.children?.length);
            const isOpen = openDropdown === item.label;
            const parentHasActiveChild = hasActiveChild(item);

            return (
              <div
                key={item.label}
                className="relative flex h-full items-center"
                onMouseEnter={() => {
                  if (hasChildren) {
                    openNow(item.label);
                  }
                }}
                onMouseLeave={() => {
                  if (hasChildren) {
                    closeSoon();
                  }
                }}
              >
                <Link
                  href={hasChildren ? "#" : item.href}
                  onClick={(event) => {
                    if (hasChildren) {
                      event.preventDefault();
                      setOpenDropdown(isOpen ? null : item.label);
                    }
                  }}
                  className={[
                    "group relative flex items-center gap-1",
                    "rounded-lg px-3 py-2.5 xl:px-4",
                    "text-sm font-medium transition-all duration-300",
                    active || parentHasActiveChild
                      ? "bg-white/10 text-primary-foreground ring-1 ring-white/15"
                      : "text-primary-foreground/65 hover:bg-white/5 hover:text-primary-foreground",
                  ].join(" ")}
                >
                  {item.label === "LARAS" && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="relative z-10 h-4 w-4 shrink-0 text-amber-300"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2.5v2.2"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <circle cx="12" cy="2.2" r="1.2" fill="currentColor" />
                      <rect
                        x="4"
                        y="5.5"
                        width="16"
                        height="13"
                        rx="4.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        fill="currentColor"
                        fillOpacity="0.14"
                      />
                      <circle cx="9.2" cy="11.5" r="1.35" fill="currentColor" />
                      <circle cx="14.8" cy="11.5" r="1.35" fill="currentColor" />
                      <path
                        d="M9.5 15c.7.6 1.6.9 2.5.9s1.8-.3 2.5-.9"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M2.2 10.5v3M21.8 10.5v3"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  <span className="relative z-10">{item.label}</span>

                  {hasChildren && (
                    <ChevronDown
                      className={[
                        "relative z-10 h-3.5 w-3.5",
                        "transition-transform duration-300",
                        isOpen ? "rotate-180" : "",
                      ].join(" ")}
                    />
                  )}

                  <span
                    className={[
                      "absolute inset-x-4 -bottom-px",
                      "h-[2px] rounded-full bg-accent",
                      "transition-transform duration-300",
                      active || parentHasActiveChild
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100",
                    ].join(" ")}
                  />
                </Link>

                {hasChildren && (
                  <div
                    className={[
                      "absolute left-1/2 top-full z-50 w-84",
                      "-translate-x-1/2 pt-2 transition-all duration-300",
                      isOpen
                        ? "pointer-events-auto translate-y-0 opacity-100"
                        : "pointer-events-none -translate-y-2 opacity-0",
                    ].join(" ")}
                  >
                    {/* Outer Card with layered glassmorphism & rich gradient */}
                    <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#0e3b6e]/95 via-[#092b52]/98 to-[#061e38]/98 p-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
                      {/* Decorative Background Elements */}
                      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />
                      <div className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-blue-400/15 blur-2xl" />

                      {/* Subtle elegant grid pattern */}
                      <div
                        className="pointer-events-none absolute inset-0 opacity-[0.04]"
                        style={{
                          backgroundImage:
                            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                          backgroundSize: "24px 24px",
                        }}
                      />
                      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent" />

                      <div className="relative flex flex-col gap-1">
                        {item.children!.map((child, index) => {
                          const childActive = isChildActive(child);
                          const Icon = child.icon;

                          return (
                            <Link
                              key={child.label}
                              href={child.href}
                              onClick={() => setOpenDropdown(null)}
                              style={{
                                transitionDelay: isOpen
                                  ? `${index * 35}ms`
                                  : "0ms",
                              }}
                              className={[
                                "group/item relative flex items-center gap-3",
                                "overflow-hidden rounded-xl p-2.5",
                                "text-sm transition-all duration-300",
                                childActive
                                  ? "bg-gradient-to-r from-white/15 to-white/5 text-white ring-1 ring-white/20 shadow-inner"
                                  : "text-white/80 hover:bg-white/10 hover:text-white",
                              ].join(" ")}
                            >
                              {/* Hover Glow Highlight */}
                              <span className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-accent/15 via-white/5 to-transparent transition-transform duration-300 group-hover/item:scale-x-100" />

                              {/* Left Golden Accent Indicator */}
                              <span
                                className={[
                                  "absolute left-0 inset-y-1.5 w-[3px]",
                                  "rounded-r-full bg-accent shadow-[0_0_8px_rgba(200,165,90,0.8)]",
                                  "transition-transform duration-300",
                                  childActive
                                    ? "scale-y-100"
                                    : "scale-y-0 group-hover/item:scale-y-100",
                                ].join(" ")}
                              />

                              {/* Icon with elegant frosted badge */}
                              {Icon && (
                                <span
                                  className={[
                                    "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                                    "transition-all duration-300",
                                    childActive
                                      ? "bg-accent text-slate-900 shadow-md shadow-accent/30 ring-1 ring-accent"
                                      : "bg-white/10 text-white/90 ring-1 ring-white/15 group-hover/item:bg-accent/20 group-hover/item:text-accent group-hover/item:ring-accent/40",
                                  ].join(" ")}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                              )}

                              {/* Label & Description */}
                              <div className="relative z-10 flex min-w-0 flex-1 flex-col">
                                <span
                                  className={[
                                    "font-medium leading-snug transition-transform duration-300",
                                    "group-hover/item:translate-x-0.5",
                                    childActive
                                      ? "font-semibold text-white"
                                      : "text-white/90",
                                  ].join(" ")}
                                >
                                  {child.label}
                                </span>
                                {child.description && (
                                  <span className="truncate text-[11px] leading-tight text-white/50 group-hover/item:text-white/70">
                                    {child.description}
                                  </span>
                                )}
                              </div>

                              {/* Sleek Right Arrow */}
                              <ArrowRight
                                className={[
                                  "relative z-10 h-3.5 w-3.5 shrink-0 text-accent",
                                  "opacity-0 -translate-x-2 transition-all duration-300",
                                  "group-hover/item:translate-x-0 group-hover/item:opacity-100",
                                  childActive ? "translate-x-0 opacity-100" : "",
                                ].join(" ")}
                              />
                            </Link>
                          );
                        })}
                      </div>

                      {/* Bottom Subtle Gradient Bar */}
                      <div className="mt-2 h-[1px] w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href={isLoggedIn ? "/admin/dashboard" : "/auth"}
            className="ml-3 self-center inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-xs font-bold text-white shadow-md shadow-emerald-950/25 ring-1 ring-emerald-300/40 transition-all duration-200 hover:from-emerald-400 hover:to-teal-500 hover:scale-[1.03] active:scale-[0.98]"
          >
            {isLoggedIn ? (
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-100" />
            ) : (
              <Scale className="h-3.5 w-3.5 text-emerald-100" />
            )}
            <span>{isLoggedIn ? "Dashboard" : "E-Harmonisasi"}</span>
          </Link>
        </nav>

        <div className="relative z-20 ml-auto flex shrink-0 items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
            className={[
              "flex h-10 w-10 items-center justify-center",
              "rounded-lg text-primary-foreground",
              "transition-all duration-200",
              "hover:bg-white/10 hover:scale-105",
            ].join(" ")}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      <nav
        className={[
          "overflow-hidden border-t border-white/10 bg-gradient-to-b from-[#0d3b73] to-[#b38600]",
          "transition-all duration-300 lg:hidden",
          mobileOpen
            ? "max-h-[1000px] opacity-100"
            : "max-h-0 border-t-transparent opacity-0",
        ].join(" ")}
      >
        <div className="flex flex-col gap-1 px-4 py-3 sm:px-6">
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item);
            const hasChildren = Boolean(item.children?.length);
            const subOpen = mobileSubOpen === item.label;
            const parentHasActiveChild = hasActiveChild(item);

            return (
              <div key={item.label} className="overflow-hidden">
                <Link
                  href={hasChildren ? "#" : item.href}
                  onClick={(event) => {
                    if (hasChildren) {
                      event.preventDefault();
                      setMobileSubOpen(subOpen ? null : item.label);
                      return;
                    }

                    setMobileOpen(false);
                    setMobileSubOpen(null);
                  }}
                  className={[
                    "group relative flex items-center justify-between",
                    "rounded-lg px-4 py-3",
                    "text-sm font-medium transition-all duration-300",
                    active || parentHasActiveChild
                      ? "bg-white/10 text-primary-foreground ring-1 ring-white/15"
                      : "text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground",
                  ].join(" ")}
                >
                  <span className="flex items-center gap-2">
                    {item.label === "LARAS" && <Bot className="h-4 w-4 shrink-0" />}
                    <span>{item.label}</span>
                  </span>

                  {hasChildren && (
                    <ChevronDown
                      className={[
                        "h-4 w-4 transition-transform duration-300",
                        subOpen ? "rotate-180" : "",
                      ].join(" ")}
                    />
                  )}
                </Link>

                {hasChildren && (
                  <div
                    className={[
                      "grid overflow-hidden transition-all duration-300",
                      subOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    ].join(" ")}
                  >
                    <div className="min-h-0">
                      {/* Mobile Submenu Elegant Card Container */}
                      <div className="relative my-2 overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-[#0c335e] via-[#082444] to-[#05172b] p-2 shadow-xl backdrop-blur-lg">
                        {/* Decorative Background Elements */}
                        <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent/20 blur-xl" />
                        <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-blue-400/10 blur-xl" />

                        {/* Top glowing accent line */}
                        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-accent to-transparent" />

                        <div className="relative flex flex-col gap-1">
                          {item.children!.map((child, index) => {
                            const childActive = isChildActive(child);
                            const Icon = child.icon;

                            return (
                              <Link
                                key={child.label}
                                href={child.href}
                                onClick={() => {
                                  setMobileOpen(false);
                                  setMobileSubOpen(null);
                                }}
                                style={{
                                  transitionDelay: subOpen
                                    ? `${index * 35}ms`
                                    : "0ms",
                                }}
                                className={[
                                  "group/mobile-item relative flex items-center gap-3",
                                  "overflow-hidden rounded-lg p-2.5",
                                  "text-sm transition-all duration-300",
                                  childActive
                                    ? "bg-white/15 font-semibold text-primary-foreground ring-1 ring-white/20"
                                    : "text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground",
                                ].join(" ")}
                              >
                                {/* Left Active Bar */}
                                <span
                                  className={[
                                    "absolute left-0 inset-y-1.5 w-[2.5px]",
                                    "rounded-r-full bg-accent shadow-[0_0_6px_rgba(200,165,90,0.8)]",
                                    "transition-transform duration-300",
                                    childActive
                                      ? "scale-y-100"
                                      : "scale-y-0 group-hover/mobile-item:scale-y-100",
                                  ].join(" ")}
                                />

                                {Icon && (
                                  <span
                                    className={[
                                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                      childActive
                                        ? "bg-accent text-slate-900 shadow-sm"
                                        : "bg-white/10 text-white/80 ring-1 ring-white/10",
                                    ].join(" ")}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </span>
                                )}

                                <div className="flex min-w-0 flex-1 flex-col">
                                  <span className="font-medium text-white">
                                    {child.label}
                                  </span>
                                  {child.description && (
                                    <span className="truncate text-[10px] text-white/50">
                                      {child.description}
                                    </span>
                                  )}
                                </div>

                                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent opacity-60" />
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="pt-2">
            <Link
              href={isLoggedIn ? "/admin/dashboard" : "/auth"}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-950/25 ring-1 ring-emerald-300/40 transition hover:from-emerald-400 hover:to-teal-500"
            >
              {isLoggedIn ? (
                <LayoutDashboard className="h-4 w-4 text-emerald-100" />
              ) : (
                <Scale className="h-4 w-4 text-emerald-100" />
              )}
              <span>{isLoggedIn ? "Dashboard" : "E-Harmonisasi"}</span>
            </Link>
          </div>
        </div>
      </nav>
    </header>
    </>
  );
}