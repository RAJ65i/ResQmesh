"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, ShieldCheck, Server, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SourceBadge } from "@/components/StatusBadges";
import type { DashboardStats, Device, EmergencyAlert, RescueTeam } from "@/types/resq";

export default function AdminPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [teams, setTeams] = useState<RescueTeam[]>([]);

  const loadAll = useCallback(async () => {
    const [sRes, dRes, aRes, tRes] = await Promise.all([
      fetch("/api/dashboard/stats", { cache: "no-store" }),
      fetch("/api/devices", { cache: "no-store" }),
      fetch("/api/alerts", { cache: "no-store" }),
      fetch("/api/rescue-teams", { cache: "no-store" }),
    ]);
    const [s, d, a, t] = await Promise.all([sRes.json(), dRes.json(), aRes.json(), tRes.json()]);
    if (s.ok) setStats(s.stats);
    if (d.ok) setDevices(d.devices);
    if (a.ok) setAlerts(a.alerts);
    if (t.ok) setTeams(t.teams);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const exportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: "ResQMesh X",
      disclaimer: "Hackathon prototype — not a certified emergency communication service.",
      stats,
      devices,
      alerts,
      rescueTeams: teams,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resqmesh-x-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Admin & System Security Panel"
      subtitle="Database mode, gateway security posture, RBAC roles, device registry & incident report export"
      actions={
        <button type="button" onClick={exportReport} className="btn-primary py-1.5 text-xs">
          <Download className="h-3.5 w-3.5" />
          Export JSON Report
        </button>
      }
    >
      <div className="grid gap-6 md:grid-cols-3">
        <div className="glass-card p-5 space-y-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Server className="h-4 w-4 text-signal-cyan" />
            Backend & Storage
          </h2>
          <p className="text-xs text-slate-300">
            Active Mode:{" "}
            <strong className="font-mono text-emerald-300">
              {stats?.storageMode === "supabase" ? "SUPABASE_POSTGRES" : "DEMO_MEMORY_FALLBACK"}
            </strong>
          </p>
          <p className="text-[11px] text-slate-400">
            Configure <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code>, and <code>RESQ_GATEWAY_TOKEN</code> in Vercel to enable persistent PostgreSQL + Auth + Realtime.
          </p>
        </div>

        <div className="glass-card p-5 space-y-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Security Posture
          </h2>
          <ul className="space-y-1 text-xs text-slate-300">
            <li>• Zod validation on every API route</li>
            <li>• Server-only service role credentials</li>
            <li>• Gateway token auth on ESP32 ingestion</li>
            <li>• Supabase RLS policies across all 10 tables</li>
            <li>• Idempotent dedup by unique <code>event_id</code></li>
          </ul>
        </div>

        <div className="glass-card p-5 space-y-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-300" />
            RBAC Role Matrix
          </h2>
          <ul className="space-y-1 text-xs text-slate-300">
            <li><strong className="text-white">admin:</strong> Full users, devices, teams & alerts</li>
            <li><strong className="text-white">commander:</strong> Review AI priority, dispatch teams</li>
            <li><strong className="text-white">rescuer:</strong> Acknowledge & update mission status</li>
            <li><strong className="text-white">viewer:</strong> Read-only live situational view</li>
          </ul>
        </div>
      </div>

      <section className="glass-card mt-6 p-5">
        <h2 className="mb-3 text-base font-bold text-white">Registered Devices ({devices.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400">
              <tr>
                <th className="py-2 pr-4">Device ID</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Battery</th>
                <th className="py-2 pr-4">Firmware</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {devices.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 pr-4 font-mono text-signal-cyan">{d.id}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{d.role}</td>
                  <td className="py-2.5 pr-4"><SourceBadge source={d.source_type} /></td>
                  <td className="py-2.5 pr-4 font-semibold text-white">{d.status}</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-300">{d.battery_pct}%</td>
                  <td className="py-2.5 pr-4 font-mono text-slate-400">{d.firmware_version}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
