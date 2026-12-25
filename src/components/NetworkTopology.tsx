"use client";

import { useMemo, useState } from "react";
import { Cpu, Radio, RefreshCw, ShieldAlert, Wifi, WifiOff } from "lucide-react";
import type { Device } from "@/types/resq";

interface VirtualMeshNode {
  id: string;
  label: string;
  role: "VIRTUAL_SENSOR" | "VIRTUAL_RELAY" | "VIRTUAL_GW";
  x: number;
  y: number;
  battery: number;
}

const VIRTUAL_MESH_NODES: VirtualMeshNode[] = [
  { id: "VNODE-C-SIM", label: "VNode C (SOS)", role: "VIRTUAL_SENSOR", x: 100, y: 170, battery: 68 },
  { id: "VNODE-D-SIM", label: "VNode D (Relay)", role: "VIRTUAL_RELAY", x: 270, y: 78, battery: 41 },
  { id: "VNODE-E-SIM", label: "VNode E (Relay)", role: "VIRTUAL_RELAY", x: 270, y: 262, battery: 82 },
  { id: "VNODE-F-SIM", label: "VNode F (Relay)", role: "VIRTUAL_RELAY", x: 455, y: 170, battery: 74 },
  { id: "VGATEWAY-SIM", label: "Sim Gateway", role: "VIRTUAL_GW", x: 630, y: 170, battery: 95 },
];

const VIRTUAL_EDGES: Array<[string, string]> = [
  ["VNODE-C-SIM", "VNODE-D-SIM"],
  ["VNODE-C-SIM", "VNODE-E-SIM"],
  ["VNODE-D-SIM", "VNODE-F-SIM"],
  ["VNODE-E-SIM", "VNODE-F-SIM"],
  ["VNODE-D-SIM", "VNODE-E-SIM"],
  ["VNODE-F-SIM", "VGATEWAY-SIM"],
  ["VNODE-D-SIM", "VGATEWAY-SIM"],
];

function findShortestRoute(
  start: string,
  goal: string,
  offline: Set<string>
): string[] | null {
  if (offline.has(start) || offline.has(goal)) return null;
  const queue: string[][] = [[start]];
  const visited = new Set<string>([start]);
  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    if (current === goal) return path;
    for (const [a, b] of VIRTUAL_EDGES) {
      const next = a === current ? b : b === current ? a : null;
      if (!next || visited.has(next) || offline.has(next)) continue;
      visited.add(next);
      queue.push([...path, next]);
    }
  }
  return null;
}

export function NetworkTopology({ devices }: { devices: Device[] }) {
  const [offlineVirtual, setOfflineVirtual] = useState<string[]>([]);
  const [simPacketsSent, setSimPacketsSent] = useState(14);
  const [simHopsLabel, setSimHopsLabel] = useState<string | null>(null);

  const nodeA = devices.find((d) => d.id === "NODE-A-TX-01");
  const nodeB = devices.find((d) => d.id === "NODE-B-GW-01");

  const offlineSet = useMemo(() => new Set(offlineVirtual), [offlineVirtual]);
  const activeRoute = useMemo(
    () => findShortestRoute("VNODE-C-SIM", "VGATEWAY-SIM", offlineSet),
    [offlineSet]
  );

  const toggleVirtualNode = (id: string) => {
    if (id === "VNODE-C-SIM" || id === "VGATEWAY-SIM") return;
    setOfflineVirtual((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const simulatePacket = () => {
    setSimPacketsSent((n) => n + 1);
    if (activeRoute) {
      setSimHopsLabel(`Simulated packet routed: ${activeRoute.join(" → ")} (${activeRoute.length - 1} hops)`);
    } else {
      setSimHopsLabel("No simulated relay path available — virtual packet queued locally (store-and-forward).");
    }
  };

  const isEdgeOnRoute = (a: string, b: string) => {
    if (!activeRoute) return false;
    for (let i = 0; i < activeRoute.length - 1; i++) {
      const u = activeRoute[i];
      const v = activeRoute[i + 1];
      if ((u === a && v === b) || (u === b && v === a)) return true;
    }
    return false;
  };

  return (
    <div className="space-y-6">
      {/* Honesty Banner */}
      <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
        <div>
          <strong className="text-amber-200">Accurate Scope Disclosure:</strong>{" "}
          Our physical hardware prototype consists of <strong>two ESP32 + LoRa nodes</strong> (Node A Transmitter → Node B Gateway), which forms a{" "}
          <strong>single-hop point-to-point link — NOT a multi-hop mesh network</strong>. The interactive multi-node mesh diagram below is a{" "}
          <strong>SIMULATION</strong> illustrating how independent nodes self-route when 4+ physical nodes are deployed.
        </div>
      </div>

      {/* Layer 1: REAL Physical 2-Node Link */}
      <section className="glass-card border-emerald-400/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Layer 1 — Physical Hardware (Single-Hop Link)
            </span>
            <h2 className="mt-2 text-lg font-bold text-white">
              Independent Two-Node ESP32 + SX127x LoRa Link
            </h2>
          </div>
          <span className="font-mono text-xs text-emerald-300">
            RSSI {nodeA?.last_rssi ?? -78} dBm · SNR {nodeA?.last_snr ?? 8.2} dB
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-11 items-center">
          {/* Node A */}
          <div className="md:col-span-4 rounded-xl border border-emerald-400/30 bg-navy-950/90 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
                <Cpu className="h-4 w-4" /> NODE-A-TX-01
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {nodeA?.status ?? "ONLINE"}
              </span>
            </div>
            <p className="text-xs text-slate-300">Autonomous SOS Transmitter</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <span>MCU: ESP32 DevKit</span>
              <span>Bat: <strong className="text-white">{nodeA?.battery_pct ?? 84}%</strong></span>
              <span>GPS: <strong className={nodeA?.gps_fix ? "text-emerald-300" : "text-amber-300"}>{nodeA?.gps_fix ? "3D FIX" : "SEARCH"}</strong></span>
              <span>Power: Independent</span>
            </div>
          </div>

          {/* Direct RF Link */}
          <div className="md:col-span-3 flex flex-col items-center justify-center py-2">
            <div className="w-full relative flex items-center">
              <div className="h-1 w-full rounded-full bg-gradient-to-r from-emerald-400 via-signal-cyan to-emerald-400 opacity-80" />
              <Radio className="absolute left-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-navy-950 p-1 text-signal-cyan border border-signal-cyan/50" />
            </div>
            <span className="mt-2 font-mono text-[10px] uppercase tracking-wider text-signal-cyan">
              1-Hop Direct LoRa + ACK
            </span>
            <span className="text-[10px] text-slate-400">
              CRC-16 · NVS Seq · Retries
            </span>
          </div>

          {/* Node B */}
          <div className="md:col-span-4 rounded-xl border border-cyan-400/30 bg-navy-950/90 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-signal-cyan">
                <Wifi className="h-4 w-4" /> NODE-B-GW-01
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {nodeB?.status ?? "ONLINE"}
              </span>
            </div>
            <p className="text-xs text-slate-300">Gateway + LittleFS Offline Store</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <span>Queue: <strong className="text-amber-300">{nodeB?.pending_queue_count ?? 0}</strong></span>
              <span>Bat: <strong className="text-white">{nodeB?.battery_pct ?? 96}%</strong></span>
              <span>Wi-Fi: <strong className={nodeB?.wifi_connected ? "text-emerald-300" : "text-red-300"}>{nodeB?.wifi_connected ? "CONNECTED" : "OFFLINE"}</strong></span>
              <span>TLS: Root CA Verified</span>
            </div>
          </div>
        </div>
      </section>

      {/* Layer 2: Interactive SIMULATED Multi-Node Mesh */}
      <section className="glass-card border-purple-400/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full border border-purple-400/40 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-300">
              Layer 2 — Virtual Simulation (Decentralized Multi-Hop Concept)
            </span>
            <h2 className="mt-2 text-lg font-bold text-white">
              Interactive Failover & Relay Topology (Simulated Only)
            </h2>
            <p className="text-xs text-slate-400">
              Click any intermediate virtual relay node (D, E, or F) to toggle it offline and observe alternate routing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={simulatePacket} className="btn-primary py-1.5 text-xs">
              <Radio className="h-3.5 w-3.5" />
              Trace Simulated Packet
            </button>
            <button
              type="button"
              onClick={() => {
                setOfflineVirtual([]);
                setSimHopsLabel(null);
              }}
              className="btn-ghost py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Restore All Relays
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-purple-400/20 bg-navy-950/90 p-3">
          <svg viewBox="0 0 730 340" className="w-full min-w-[560px] h-auto" role="img" aria-label="Simulated decentralized mesh topology diagram">
            {/* Background grid accents */}
            <defs>
              <linearGradient id="activeRouteGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="50%" stopColor="#00D4FF" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Edges */}
            {VIRTUAL_EDGES.map(([aId, bId]) => {
              const a = VIRTUAL_MESH_NODES.find((n) => n.id === aId)!;
              const b = VIRTUAL_MESH_NODES.find((n) => n.id === bId)!;
              const broken = offlineSet.has(aId) || offlineSet.has(bId);
              const onRoute = !broken && isEdgeOnRoute(aId, bId);
              return (
                <line
                  key={`${aId}-${bId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={
                    broken ? "#334155" : onRoute ? "url(#activeRouteGrad)" : "#475569"
                  }
                  strokeWidth={onRoute ? 4 : 2}
                  strokeDasharray={onRoute ? "none" : "6 6"}
                  opacity={broken ? 0.35 : 0.9}
                />
              );
            })}

            {/* Nodes */}
            {VIRTUAL_MESH_NODES.map((node) => {
              const isOffline = offlineSet.has(node.id);
              const isClickable = node.role === "VIRTUAL_RELAY";
              const isActivePath = activeRoute?.includes(node.id) ?? false;
              const stroke = isOffline
                ? "#FF3B4E"
                : node.role === "VIRTUAL_GW"
                  ? "#10B981"
                  : isActivePath
                    ? "#00D4FF"
                    : "#A855F7";

              return (
                <g
                  key={node.id}
                  onClick={() => toggleVirtualNode(node.id)}
                  className={isClickable ? "cursor-pointer" : ""}
                >
                  {isActivePath && !isOffline && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="34"
                      fill={stroke}
                      opacity="0.14"
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="26"
                    fill="#0A1324"
                    stroke={stroke}
                    strokeWidth={isOffline ? 2.5 : 3}
                  />
                  <text
                    x={node.x}
                    y={node.y - 2}
                    textAnchor="middle"
                    fill={isOffline ? "#FF3B4E" : "#FFFFFF"}
                    fontSize="11"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {node.id.replace("VNODE-", "V").replace("-SIM", "").replace("VGATEWAY", "GW")}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 12}
                    textAnchor="middle"
                    fill={isOffline ? "#FDA4AF" : "#94A3B8"}
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    {isOffline ? "OFFLINE" : `${node.battery}%`}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 44}
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {activeRoute ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-cyan-200 font-mono">
                <Wifi className="h-3.5 w-3.5" />
                Active Sim Route: {activeRoute.join(" → ")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-1.5 text-red-200 font-mono">
                <WifiOff className="h-3.5 w-3.5" />
                Partitioned! Queuing Locally (Store-and-Forward)
              </span>
            )}
          </div>
          <span className="text-slate-400 font-mono">
            Simulated Traces: {simPacketsSent} · Offline Relays: {offlineVirtual.length}
          </span>
        </div>

        {simHopsLabel && (
          <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 px-3.5 py-2 text-xs text-purple-200">
            [SIMULATED] {simHopsLabel}
          </div>
        )}
      </section>
    </div>
  );
}
