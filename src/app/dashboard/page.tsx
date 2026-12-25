"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Database,
  RefreshCw,
  ShieldAlert,
  UploadCloud,
  Users,
  WifiOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  AlertStatusBadge,
  PriorityBadge,
  SourceBadge,
  SyncBadge,
} from "@/components/StatusBadges";
import { formatRelativeTime } from "@/lib/utils";
import type { DashboardStats, Device, EmergencyAlert, RescueTeam } from "@/types/resq";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [teams, setTeams] = useState<RescueTeam[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [sRes, aRes, dRes, tRes] = await Promise.all([
        fetch("/api/dashboard/stats", { cache: "no-store" }),
        fetch("/api/alerts", { cache: "no-store" }),
        fetch("/api/devices", { cache: "no-store" }),
        fetch("/api/rescue-teams", { cache: "no-store" }),
      ]);
      const [sJson, aJson, dJson, tJson] = await Promise.all([
        sRes.json(),
        aRes.json(),
        dRes.json(),
        tRes.json(),
      ]);
      if (sJson.ok) setStats(sJson.stats);
      if (aJson.ok) setAlerts(aJson.alerts);
      if (dJson.ok) setDevices(dJson.devices);
      if (tJson.ok) setTeams(tJson.teams);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, [loadData]);

  const kpis = [
    {
      label: "Total Alerts",
      value: stats?.totalAlerts ?? "—",
      sub: `${stats?.hardwareAlerts ?? 0} HW · ${stats?.simulationAlerts ?? 0} SIM`,
      icon: Activity,
      tone: "text-signal-cyan",
    },
    {
      label: "Active SOS Alerts",
      value: stats?.activeSosAlerts ?? "—",
      sub: `${stats?.criticalAlerts ?? 0} critical priority`,
      icon: ShieldAlert,
      tone: "text-signal-red",
    },
    {
      label: "Connected Devices",
      value: stats?.connectedDevices ?? "—",
      sub: `${stats?.offlineDevices ?? 0} offline`,
      icon: Cpu,
      tone: "text-emerald-400",
    },
    {
      label: "Pending Sync Queue",
      value: stats?.pendingSyncEvents ?? "—",
      sub: `${stats?.duplicatePacketsDropped ?? 0} dups dropped`,
      icon: UploadCloud,
      tone: "text-amber-300",
    },
    {
      label: "Available Rescue Teams",
      value: stats ? `${stats.availableRescueTeams}/${stats.totalRescueTeams}` : "—",
      sub: `${stats?.activeAssignments ?? 0} active missions`,
      icon: Users,
      tone: "text-sky-300",
    },
  ];

  const priorityCounts = {
    CRITICAL: alerts.filter((a) => (a.override_priority ?? a.ai_priority) === "CRITICAL").length,
    HIGH: alerts.filter((a) => (a.override_priority ?? a.ai_priority) === "HIGH").length,
    MEDIUM: alerts.filter((a) => (a.override_priority ?? a.ai_priority) === "MEDIUM").length,
    LOW: alerts.filter((a) => (a.override_priority ?? a.ai_priority) === "LOW").length,
  };
  const maxBar = Math.max(1, ...Object.values(priorityCounts));

  return (
    <AppShell
      title="Command Center Dashboard"
      subtitle="Real-time disaster operations overview across hardware & digital twin simulation"
      actions={
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200">
            <Database className="h-3.5 w-3.5" />
            {stats?.storageMode === "supabase" ? "Supabase Live DB" : "Demo Store (Add Supabase Keys)"}
          </span>
          <button type="button" onClick={loadData} className="btn-ghost py-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link href="/sos" className="btn-danger py-1.5 text-xs">
            <ShieldAlert className="h-3.5 w-3.5" />
            Create SOS
          </Link>
        </>
      }
    >
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="glass-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{k.label}</span>
                <Icon className={`h-4 w-4 ${k.tone}`} />
              </div>
              <p className={`mt-2 text-3xl font-extrabold ${k.tone}`}>{k.value}</p>
              <p className="mt-1 text-[11px] text-slate-400">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Recent Alerts */}
        <section className="glass-card p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Recent Emergency Activities</h2>
              <p className="text-xs text-slate-400">
                Hardware alerts and simulated events are clearly separated
              </p>
            </div>
            <Link href="/sos" className="text-xs font-semibold text-signal-cyan hover:underline flex items-center gap-1">
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {alerts.slice(0, 6).map((alert) => (
              <div
                key={alert.id}
                className="rounded-xl border border-white/10 bg-navy-950/75 p-4 transition hover:border-cyan-400/30"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-signal-cyan">{alert.event_id}</span>
                      <SourceBadge source={alert.source_type} />
                      <PriorityBadge priority={alert.override_priority ?? alert.ai_priority} />
                      <AlertStatusBadge status={alert.status} />
                      <SyncBadge status={alert.sync_status} />
                    </div>
                    <h3 className="text-sm font-semibold text-white">{alert.title}</h3>
                    <p className="text-xs text-slate-400">
                      Device: <span className="font-mono text-slate-300">{alert.device_id}</span> ·{" "}
                      {alert.affected_people} affected · AI Score {alert.ai_score}/100 ·{" "}
                      {formatRelativeTime(alert.created_at)}
                    </p>
                  </div>
                  <Link href="/rescue" className="btn-ghost py-1.5 px-3 text-xs">
                    Coordinate
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Priority Chart + Node Health */}
        <div className="space-y-6 lg:col-span-4">
          <section className="glass-card p-5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              AI Priority Breakdown
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Explainable suggestions — human review required
            </p>
            <div className="mt-4 space-y-3">
              {(
                [
                  ["CRITICAL", "bg-signal-red"],
                  ["HIGH", "bg-amber-400"],
                  ["MEDIUM", "bg-signal-cyan"],
                  ["LOW", "bg-slate-400"],
                ] as const
              ).map(([lvl, bar]) => (
                <div key={lvl}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-semibold text-slate-300">{lvl}</span>
                    <span className="font-mono text-slate-400">{priorityCounts[lvl]}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar} transition-all duration-500`}
                      style={{ width: `${(priorityCounts[lvl] / maxBar) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Node Status</h2>
              <Link href="/hardware" className="text-xs text-signal-cyan hover:underline">
                Details
              </Link>
            </div>
            <div className="space-y-2.5">
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-navy-950/75 px-3 py-2.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{d.id}</p>
                    <p className="text-[10px] text-slate-400">
                      {d.source_type === "HARDWARE" ? "Physical ESP32" : "Virtual Twin"} · Bat {d.battery_pct}%
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      d.status === "ONLINE"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card p-5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <WifiOff className="h-4 w-4 text-signal-cyan" />
              Quick Modules
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/map" className="btn-ghost text-xs py-2.5">Live Map</Link>
              <Link href="/network" className="btn-ghost text-xs py-2.5">Node Network</Link>
              <Link href="/hardware" className="btn-ghost text-xs py-2.5">HW Test Lab</Link>
              <Link href="/simulation" className="btn-ghost text-xs py-2.5">Digital Twin</Link>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              {teams.length} rescue units registered across water, EMS & urban SAR.
            </p>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
