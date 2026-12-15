"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Handshake,
  Home,
  Layers,
  LogIn,
  Mail,
  Menu,
  UserPlus,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "#home", label: "Home", icon: Home },
  { href: "#challenges", label: "Why Integrated", icon: Compass },
  { href: "#offerings", label: "What We Provide", icon: Layers },
  { href: "#curriculum", label: "Curriculum", icon: BookOpen },
  { href: "#roadmap", label: "Partnership", icon: Handshake },
  { href: "#contact", label: "Contact Us", icon: Mail },
];

export function SideNav() {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const expanded = hovered || pinned;

  return (
    <div data-home-sidenav="true">
      {/* Desktop Fixed Left Rail (>= 768px): 72px collapsed, expands over content */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden md:flex fixed inset-y-0 left-0 z-40 flex-col justify-between bg-white/95 backdrop-blur-md border-r border-slate-200/80 transition-all duration-200 overflow-hidden ${
          expanded ? "w-64 shadow-xl" : "w-[72px] shadow-xs"
        }`}
      >
        <div>
          <div className="h-1 w-full bg-gradient-to-r from-[#0f1f4b] via-blue-600 to-emerald-500" />

          {/* Brand & Expand Toggle */}
          <div className="px-3 py-4 border-b border-slate-200/80 flex items-center justify-between gap-2">
            <a href="#home" className="flex items-center gap-2.5 min-w-0">
              <div className="shrink-0 rounded-xl bg-slate-50 border border-slate-200/80 p-1">
                <img
                  src="/img/logo.jpg"
                  alt="NavDisha Education"
                  className="h-8 w-8 object-contain rounded-md"
                />
              </div>
              {expanded && (
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="text-[11px] font-extrabold tracking-wider text-[#0f1f4b] uppercase truncate">
                    NavDisha Education
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-700 truncate">
                    Empowering Schools
                  </span>
                </div>
              )}
            </a>

            {expanded && (
              <button
                type="button"
                onClick={() => setPinned((v) => !v)}
                aria-label={pinned ? "Collapse navigation" : "Pin navigation"}
                className="shrink-0 rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0f1f4b] cursor-pointer"
              >
                {pinned ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Section Links + Enquire Now */}
          <nav className="p-2.5 space-y-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  title={link.label}
                  onClick={() => setPinned(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0f1f4b] transition-colors ${
                    expanded ? "" : "justify-center"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0 text-[#0f1f4b]" />
                  {expanded && <span className="truncate">{link.label}</span>}
                </a>
              );
            })}

            <div className="pt-2">
              <a
                href="#contact"
                title="Enquire Now"
                onClick={() => setPinned(false)}
                className={`flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white text-sm font-semibold py-2.5 transition shadow-sm ${
                  expanded ? "px-4" : "px-2"
                }`}
              >
                {expanded ? (
                  <>
                    <span>Enquire Now</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                ) : (
                  <ArrowRight className="w-4 h-4 shrink-0" />
                )}
              </a>
            </div>
          </nav>
        </div>

        {/* Bottom Portal Auth Links */}
        <div className="p-2.5 border-t border-slate-200/80 space-y-1">
          <Link
            href="/login"
            title="Login"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0f1f4b] transition-colors ${
              expanded ? "" : "justify-center"
            }`}
          >
            <LogIn className="w-5 h-5 shrink-0 text-blue-700" />
            {expanded && <span className="truncate">Login</span>}
          </Link>
          <Link
            href="/signup"
            title="Create account"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors ${
              expanded ? "" : "justify-center"
            }`}
          >
            <UserPlus className="w-5 h-5 shrink-0 text-emerald-600" />
            {expanded && <span className="truncate">Create account</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Minimal Top Bar + Drawer (< 768px) */}
      <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="h-1 w-full bg-gradient-to-r from-[#0f1f4b] via-blue-600 to-emerald-500" />
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <a href="#home" className="flex items-center gap-2 shrink-0">
            <img
              src="/img/logo.jpg"
              alt="NavDisha Education"
              className="h-10 w-auto object-contain rounded-md"
            />
          </a>

          <div className="flex items-center gap-2">
            <a
              href="#contact"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 text-white text-xs font-semibold px-3.5 py-2 shadow-sm"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 shadow-lg">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-600"
                >
                  <Icon className="w-4 h-4 text-[#0f1f4b]" />
                  <span>{link.label}</span>
                </a>
              );
            })}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 block text-center rounded-full bg-emerald-600 text-white text-sm font-semibold px-5 py-2.5"
            >
              Enquire Now →
            </a>
            <div className="pt-2 mt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#0f1f4b] hover:bg-slate-50"
              >
                <LogIn className="w-3.5 h-3.5 text-blue-700" />
                <span>Login</span>
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0f1f4b] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#19337a]"
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-300" />
                <span>Create account</span>
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
