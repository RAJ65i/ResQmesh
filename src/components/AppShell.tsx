"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Cpu,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Network,
  Radio,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Users,
  Waves,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Command Center", icon: LayoutDashboard },
  { href: "/sos", label: "Emergency SOS", icon: ShieldAlert },
  { href: "/map", label: "Live Disaster Map", icon: MapIcon },
  { href: "/network", label: "Node Network", icon: Network },
  { href: "/hardware", label: "Hardware & Testing", icon: Cpu },
  { href: "/rescue", label: "Rescue Teams", icon: Users },
  { href: "/simulation", label: "ResQVision Twin", icon: Waves },
  { href: "/logs", label: "Comm & Sync Logs", icon: ScrollText },
  { href: "/admin", label: "Admin Panel", icon: ShieldCheck },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-navy-950 bg-grid-pattern bg-[size:42px_42px]">
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-navy-950 via-navy-950/95 to-[#08162e]/90" />

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-cyan-400/15 bg-navy-900/90 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-signal-red to-rose-600 shadow-glowRed">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-wide text-white group-hover:text-signal-cyan transition">
                RESQMESH <span className="text-signal-cyan">X</span>
              </p>
              <p className="text-[10px] tracking-widest text-slate-400 uppercase">
                Command Console
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "border border-signal-cyan/35 bg-signal-cyan/15 text-signal-cyan shadow-glowCyan"
                    : "border border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200/90">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
            <Activity className="h-3.5 w-3.5" />
            Prototype Notice
          </div>
          2 physical ESP32-LoRa nodes (A & B). Virtual nodes C & D are simulation-only. Not a certified emergency service.
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-72 flex-col border-r border-cyan-400/20 bg-navy-900 p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-extrabold text-white">
                RESQMESH <span className="text-signal-cyan">X</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      active
                        ? "bg-signal-cyan/15 text-signal-cyan border border-signal-cyan/30"
                        : "text-slate-300 hover:bg-white/5"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 lg:pl-64">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-navy-950/80 px-4 py-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-white/15 p-2 text-slate-200 hover:bg-white/5 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-400 sm:text-sm">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </header>

        <main className="mx-auto max-w-[1440px] p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
