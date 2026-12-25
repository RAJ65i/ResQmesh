"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  UploadCloud,
  Waves,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatRelativeTime } from "@/lib/utils";
import type { DisasterScenario, SimulationTimelineEvent } from "@/types/resq";

export default function SimulationPage() {
  const [scenario, setScenario] = useState<DisasterScenario | null>(null);
  const [timeline, setTimeline] = useState<SimulationTimelineEvent[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadState = useCallback(async () => {
    const [sRes, stRes] = await Promise.all([
      fetch("/api/simulation/scenario", { cache: "no-store" }),
      fetch("/api/dashboard/stats", { cache: "no-store" }),
    ]);
    const [sJson, stJson] = await Promise.all([sRes.json(), stRes.json()]);
    if (sJson.ok) {
      setScenario(sJson.scenario);
      setTimeline(sJson.timeline);
    }
    if (stJson.ok) setPendingCount(stJson.stats.pendingSyncEvents);
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const sendAction = async (
    action:
      | "START"
      | "PAUSE"
      | "RESET"
      | "TOGGLE_OUTAGE"
      | "FLUSH_SYNC"
      | "UPDATE"
      | "SWITCH_HAZARD",
    extra?: Record<string, unknown>
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/simulation/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (json.ok) {
        setScenario(json.scenario);
        setTimeline(json.timeline);
        if (action === "FLUSH_SYNC") {
          setNotice(`Synchronized ${json.flushedCount} queued offline event(s) with HTTP 200 confirmation.`);
        } else {
          setNotice(`Simulation action ${action} applied.`);
        }
        await loadState();
      }
    } finally {
      setBusy(false);
    }
  };

  const triggerVirtualSos = async (device_id: "VNODE-C-SIM" | "VNODE-D-SIM") => {
    setBusy(true);
    try {
      const res = await fetch("/api/simulation/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device_id }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(
          `[SIMULATED] ${json.alert.event_id} emitted by ${device_id} (${
            json.queued_offline ? "QUEUED_LOCAL due to simulated outage" : "SYNCED"
          }).`
        );
        await loadState();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="ResQVision — Disaster Digital Twin"
      subtitle="Clearly labeled simulated Flood, Cyclone & Landslide scenarios, virtual nodes, outage stress-testing & queue replay"
    >
      <div className="mb-5 rounded-xl border border-purple-400/35 bg-purple-500/10 px-4 py-2.5 text-xs text-purple-200">
        <strong>SIMULATION MODE NOTICE:</strong> All events and scenarios (Flood, Cyclone, Landslide) generated on this page represent virtual digital-twin traffic — never physical LoRa RF transmission. Every simulated record is permanently labeled <code className="text-purple-100">SIMULATION</code>.
      </div>

      {/* Hazard Scenario Preset Switcher */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {(
          [
            {
              type: "FLOOD",
              title: "[SIMULATED] Flood Scenario",
              desc: "Rising water inundation, submerged ground floors, boat dispatch drills.",
            },
            {
              type: "CYCLONE",
              title: "[SIMULATED] Cyclone Scenario",
              desc: "120 km/h gusts, downed power poles, storm surge & fallen tree blockages.",
            },
            {
              type: "LANDSLIDE",
              title: "[SIMULATED] Landslide Scenario",
              desc: "Saturated hill slope failure, boulder blockages & SAR collapse response.",
            },
          ] as const
        ).map((item) => {
          const active = scenario?.hazard_type === item.type;
          return (
            <button
              key={item.type}
              type="button"
              disabled={busy}
              onClick={() => sendAction("SWITCH_HAZARD", { hazard_type: item.type })}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-signal-cyan bg-signal-cyan/15 shadow-glowCyan"
                  : "border-white/10 bg-navy-900/70 hover:border-purple-400/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{item.title}</span>
                {active && (
                  <span className="rounded-full bg-signal-cyan px-2 py-0.5 text-[9px] font-extrabold text-navy-950">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">{item.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Control Panel */}
        <section className="glass-card p-5 lg:col-span-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Waves className="h-5 w-5 text-purple-300" />
                {scenario?.name ?? "Flood Digital Twin"}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Status: <strong className="text-signal-cyan">{scenario?.status ?? "—"}</strong> · Hazard:{" "}
                {scenario?.hazard_type ?? "FLOOD"} · Severity {scenario?.severity_level ?? 3}/5
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                scenario?.network_outage_active
                  ? "bg-red-500/20 text-red-300"
                  : "bg-emerald-500/20 text-emerald-300"
              }`}
            >
              {scenario?.network_outage_active ? (
                <><WifiOff className="h-3 w-3" /> OUTAGE ACTIVE</>
              ) : (
                <><Wifi className="h-3 w-3" /> WAN ONLINE</>
              )}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => sendAction("START")} className="btn-primary text-xs">
              <Play className="h-3.5 w-3.5" /> Start Simulation
            </button>
            <button type="button" disabled={busy} onClick={() => sendAction("PAUSE")} className="btn-ghost text-xs">
              <Pause className="h-3.5 w-3.5" /> Pause
            </button>
            <button type="button" disabled={busy} onClick={() => sendAction("RESET")} className="btn-ghost text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Flood Severity Level</span>
                <span className="font-mono text-signal-cyan">{scenario?.severity_level ?? 3}/5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={scenario?.severity_level ?? 3}
                onChange={(e) =>
                  sendAction("UPDATE", { severity_level: Number(e.target.value) })
                }
                className="w-full accent-purple-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Simulated Affected Radius</span>
                <span className="font-mono text-signal-cyan">{scenario?.radius_meters ?? 1750} m</span>
              </div>
              <input
                type="range"
                min={500}
                max={5000}
                step={250}
                value={scenario?.radius_meters ?? 1750}
                onChange={(e) =>
                  sendAction("UPDATE", { radius_meters: Number(e.target.value) })
                }
                className="w-full accent-signal-cyan"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Virtual SOS & Offline Queue Stress Test
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => triggerVirtualSos("VNODE-C-SIM")}
                className="btn-danger text-xs"
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Virtual SOS (Node C)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => triggerVirtualSos("VNODE-D-SIM")}
                className="btn-danger text-xs"
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Virtual SOS (Node D)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => sendAction("TOGGLE_OUTAGE")}
                className="btn-ghost text-xs"
              >
                {scenario?.network_outage_active ? (
                  <><Wifi className="h-3.5 w-3.5 text-emerald-400" /> Restore WAN Link</>
                ) : (
                  <><WifiOff className="h-3.5 w-3.5 text-amber-300" /> Simulate Outage</>
                )}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => sendAction("FLUSH_SYNC")}
                className="btn-primary text-xs"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                Flush Queue ({pendingCount})
              </button>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-3 text-xs text-cyan-200">
              {notice}
            </div>
          )}
        </section>

        {/* Scenario Timeline */}
        <section className="glass-card p-5 lg:col-span-6 space-y-3">
          <h2 className="text-base font-bold text-white">Scenario Timeline</h2>
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {timeline.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-purple-400/20 bg-navy-950/80 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                    [SIMULATED] {ev.event_type}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(ev.created_at)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-white">{ev.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{ev.details}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
