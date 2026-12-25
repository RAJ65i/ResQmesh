"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Layers, PlusCircle, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, SourceBadge } from "@/components/StatusBadges";
import type { MapLayerToggles } from "@/components/DisasterMapCanvas";
import type {
  Device,
  DisasterScenario,
  EmergencyAlert,
  RescueTeam,
} from "@/types/resq";

const DisasterMapCanvas = dynamic(
  () => import("@/components/DisasterMapCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[560px] items-center justify-center rounded-2xl border border-cyan-400/20 bg-navy-900 text-sm text-slate-400">
        Loading OpenStreetMap Disaster Canvas...
      </div>
    ),
  }
);

export default function LiveMapPage() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [teams, setTeams] = useState<RescueTeam[]>([]);
  const [scenario, setScenario] = useState<DisasterScenario | null>(null);
  const [clickedPos, setClickedPos] = useState<{ lat: number; lng: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [layers, setLayers] = useState<MapLayerToggles>({
    alerts: true,
    hardwareNodes: true,
    virtualNodes: true,
    teams: true,
    floodZone: true,
  });

  const loadAll = useCallback(async () => {
    const [aRes, dRes, tRes, sRes] = await Promise.all([
      fetch("/api/alerts", { cache: "no-store" }),
      fetch("/api/devices", { cache: "no-store" }),
      fetch("/api/rescue-teams", { cache: "no-store" }),
      fetch("/api/simulation/scenario", { cache: "no-store" }),
    ]);
    const [a, d, t, s] = await Promise.all([
      aRes.json(),
      dRes.json(),
      tRes.json(),
      sRes.json(),
    ]);
    if (a.ok) setAlerts(a.alerts);
    if (d.ok) setDevices(d.devices);
    if (t.ok) setTeams(t.teams);
    if (s.ok) setScenario(s.scenario);
  }, []);

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 8000);
    return () => clearInterval(timer);
  }, [loadAll]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setClickedPos({ lat, lng });
  }, []);

  const dropSimulatedSos = async () => {
    if (!clickedPos) return;
    const res = await fetch("/api/simulation/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        device_id: "VNODE-C-SIM",
        latitude: clickedPos.lat,
        longitude: clickedPos.lng,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setStatusMsg(`Dropped simulated SOS ${json.alert.event_id} at ${clickedPos.lat}, ${clickedPos.lng}`);
      setClickedPos(null);
      await loadAll();
    }
  };

  return (
    <AppShell
      title="Live Disaster Map"
      subtitle="OpenStreetMap tactical view of SOS alerts, physical LoRa nodes, virtual twins, rescue units & flood zones"
      actions={
        <button type="button" onClick={loadAll} className="btn-ghost py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Sync Map
        </button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-9 space-y-4">
          {/* Layer Toggle Bar */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-signal-cyan mr-2">
                <Layers className="h-4 w-4" />
                Layers:
              </span>
              {(
                [
                  ["alerts", "SOS Alerts"],
                  ["hardwareNodes", "Physical Nodes (A/B)"],
                  ["virtualNodes", "Virtual Nodes (C/D)"],
                  ["teams", "Rescue Teams"],
                  ["floodZone", `Simulated ${scenario?.hazard_type ?? "Hazard"} Zone`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    layers[key]
                      ? "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">Click anywhere on map to place a simulated SOS</p>
          </div>

          <DisasterMapCanvas
            alerts={alerts}
            devices={devices}
            teams={teams}
            scenario={scenario}
            layers={layers}
            onMapClick={handleMapClick}
          />

          {clickedPos && (
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 border-purple-400/35 px-4 py-3">
              <p className="text-xs text-purple-200 font-mono">
                Selected Coordinates: {clickedPos.lat}, {clickedPos.lng}
              </p>
              <button type="button" onClick={dropSimulatedSos} className="btn-primary py-1.5 text-xs">
                <PlusCircle className="h-3.5 w-3.5" />
                Place Simulated SOS Here
              </button>
            </div>
          )}

          {statusMsg && (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-xs text-cyan-200">
              {statusMsg}
            </div>
          )}
        </div>

        {/* Right Legend & Live Alert Pins */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="glass-card p-4 space-y-2.5 text-xs">
            <h2 className="font-bold text-white">Tactical Legend</h2>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-signal-red" /> Critical SOS Alert</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-400" /> High Priority SOS</div>
            <div className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-emerald-500" /> Physical Node A / B (ESP32)</div>
            <div className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-purple-500" /> Virtual Twin Node (Simulated)</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-signal-cyan" /> Rescue Team Unit</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border border-dashed border-signal-cyan bg-sky-500/30" /> Simulated Flood Perimeter</div>
          </div>

          <div className="glass-card p-4 space-y-2.5 max-h-[430px] overflow-y-auto">
            <h2 className="text-sm font-bold text-white">Active Pins ({alerts.length})</h2>
            {alerts.map((a) => (
              <div key={a.id} className="rounded-xl border border-white/10 bg-navy-950/80 p-3 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] text-signal-cyan">{a.event_id}</span>
                  <PriorityBadge priority={a.override_priority ?? a.ai_priority} />
                </div>
                <p className="text-xs font-semibold text-white line-clamp-2">{a.title}</p>
                <div className="flex items-center justify-between pt-0.5">
                  <SourceBadge source={a.source_type} />
                  <span className="font-mono text-[10px] text-slate-400">{a.latitude.toFixed(3)}, {a.longitude.toFixed(3)}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
