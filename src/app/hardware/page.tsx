"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BatteryCharging,
  Cpu,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SourceBadge } from "@/components/StatusBadges";
import { computeCrc16Hex } from "@/lib/ai-priority";
import { formatRelativeTime } from "@/lib/utils";
import type { Device, SensorReading } from "@/types/resq";

export default function HardwarePage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [sensors, setSensors] = useState<SensorReading[]>([]);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [pkt, setPkt] = useState({
    event_id: "EVT-HW-TEST-101",
    device_id: "NODE-A-TX-01",
    category: "FLOOD_RESCUE",
    affected_people: 3,
    reported_severity: 4,
    latitude: 13.0841,
    longitude: 80.2719,
    rssi: -79,
    snr: 7.8,
    battery_pct: 82,
    queued_offline: false,
  });

  const loadData = useCallback(async () => {
    const [dRes, sRes] = await Promise.all([
      fetch("/api/devices", { cache: "no-store" }),
      fetch("/api/sensors", { cache: "no-store" }),
    ]);
    const [dJson, sJson] = await Promise.all([dRes.json(), sRes.json()]);
    if (dJson.ok) setDevices(dJson.devices);
    if (sJson.ok) setSensors(sJson.readings);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sendGatewayPacket = async (customEventId?: string) => {
    setBusy(true);
    setTestResult(null);
    const eid = customEventId ?? pkt.event_id;
    const crc = computeCrc16Hex(
      `${eid}|${pkt.device_id}|${pkt.latitude.toFixed(4)}|${pkt.longitude.toFixed(4)}|${pkt.category}`
    );

    try {
      const res = await fetch("/api/device/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-demo-test-lab": "true",
        },
        body: JSON.stringify({
          ...pkt,
          event_id: eid,
          checksum_crc16: crc,
          title: `Hardware Test Packet — ${eid}`,
          description: "Submitted from Hardware Testing Lab using Node B gateway API contract.",
        }),
      });
      const json = await res.json();
      setTestResult(
        `HTTP ${res.status} · duplicate=${String(json.duplicate)} · CRC=${crc} · ${
          json.message ?? `AI=${json.ai_priority} (${json.ai_score}/100)`
        }`
      );
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const sendSensorHeartbeat = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/sensors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-demo-test-lab": "true",
        },
        body: JSON.stringify({
          device_id: "NODE-A-TX-01",
          source_type: "HARDWARE",
          battery_pct: Math.max(10, Math.round(pkt.battery_pct)),
          battery_voltage: 3.96,
          water_level_cm: 48,
          temperature_c: 29.8,
          humidity_pct: 86,
          rssi: pkt.rssi,
          snr: pkt.snr,
          gps_satellites: 8,
        }),
      });
      setTestResult(`Sensor heartbeat HTTP ${res.status} recorded for NODE-A-TX-01.`);
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const physicalNodes = devices.filter((d) => d.source_type === "HARDWARE");
  const virtualNodes = devices.filter((d) => d.source_type === "SIMULATION");

  return (
    <AppShell
      title="ResQHealth — Hardware Monitoring & Testing Lab"
      subtitle="Physical Node A & Node B telemetry, packet CRC-16 validator, duplicate test & GPIO wiring reference"
      actions={
        <button type="button" onClick={loadData} className="btn-ghost py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Telemetry
        </button>
      }
    >
      {/* Physical Hardware Nodes */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-300">
          Physical ESP32 Prototype Nodes (2 Hardware Units)
        </h2>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {physicalNodes.map((d) => (
          <div key={d.id} className="glass-card border-emerald-400/25 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-emerald-400" />
                  <span className="font-mono text-sm font-bold text-white">{d.id}</span>
                  <SourceBadge source={d.source_type} />
                </div>
                <p className="mt-1 text-xs text-slate-300">{d.name}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  d.status === "ONLINE"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-red-500/20 text-red-300"
                }`}
              >
                {d.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-white/10 bg-navy-950/80 p-3">
                <span className="text-slate-400 flex items-center gap-1"><BatteryCharging className="h-3.5 w-3.5 text-emerald-400" /> Battery</span>
                <p className="mt-1 text-lg font-bold text-white">{d.battery_pct}%</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/80 p-3">
                <span className="text-slate-400 flex items-center gap-1"><Radio className="h-3.5 w-3.5 text-signal-cyan" /> RSSI/SNR</span>
                <p className="mt-1 text-sm font-bold text-white">{d.last_rssi ?? "—"} / {d.last_snr ?? "—"}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/80 p-3">
                <span className="text-slate-400">GPS / Wi-Fi</span>
                <p className="mt-1 text-xs font-semibold text-white flex items-center gap-1">
                  {d.role === "GATEWAY" ? (
                    d.wifi_connected ? <><Wifi className="h-3.5 w-3.5 text-emerald-400" /> Wi-Fi Up</> : <><WifiOff className="h-3.5 w-3.5 text-red-400" /> Offline</>
                  ) : d.gps_fix ? "GPS Lock" : "No Fix"}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-navy-950/80 p-3">
                <span className="text-slate-400">Sync Queue</span>
                <p className="mt-1 text-lg font-bold text-amber-300">{d.pending_queue_count}</p>
              </div>
            </div>

            <div className="flex flex-wrap justify-between text-[11px] text-slate-400 border-t border-white/10 pt-3">
              <span>Last Event: <code className="text-signal-cyan">{d.last_event_id ?? "None"}</code></span>
              <span>Seen: {formatRelativeTime(d.last_seen)}</span>
              <span>FW: {d.firmware_version}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Virtual Nodes */}
      <h2 className="mt-6 mb-3 text-sm font-bold uppercase tracking-wider text-purple-300">
        Virtual Nodes (Software Digital Twin Only — Not Physical LoRa)
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {virtualNodes.map((d) => (
          <div key={d.id} className="glass-card border-purple-400/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-purple-200">{d.id}</span>
                <SourceBadge source={d.source_type} />
              </div>
              <p className="text-xs text-slate-400 mt-1">{d.name} · Bat {d.battery_pct}% · Queue {d.pending_queue_count}</p>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Last: {d.last_event_id ?? "—"}</span>
          </div>
        ))}
      </div>

      {/* Gateway Test Lab & GPIO Reference */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="glass-card p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-signal-cyan" />
                Live Gateway API Test Lab
              </h2>
              <p className="text-xs text-slate-400">
                Tests POST /api/device/events with CRC-16, idempotent duplicate detection & offline queuing
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-300">Event ID (Reuse same ID to test duplicate filter!)</label>
              <input
                className="input-field font-mono"
                value={pkt.event_id}
                onChange={(e) => setPkt({ ...pkt, event_id: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <select
                className="input-field"
                value={pkt.category}
                onChange={(e) => setPkt({ ...pkt, category: e.target.value })}
              >
                <option value="FLOOD_RESCUE">FLOOD_RESCUE</option>
                <option value="MEDICAL">MEDICAL</option>
                <option value="TRAPPED">TRAPPED</option>
                <option value="FIRE">FIRE</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Latitude</label>
              <input
                type="number"
                step="0.0001"
                className="input-field font-mono"
                value={pkt.latitude}
                onChange={(e) => setPkt({ ...pkt, latitude: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Longitude</label>
              <input
                type="number"
                step="0.0001"
                className="input-field font-mono"
                value={pkt.longitude}
                onChange={(e) => setPkt({ ...pkt, longitude: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">RSSI (dBm)</label>
              <input
                type="number"
                className="input-field font-mono"
                value={pkt.rssi}
                onChange={(e) => setPkt({ ...pkt, rssi: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Battery %</label>
              <input
                type="number"
                className="input-field font-mono"
                value={pkt.battery_pct}
                onChange={(e) => setPkt({ ...pkt, battery_pct: Number(e.target.value) })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={pkt.queued_offline}
              onChange={(e) => setPkt({ ...pkt, queued_offline: e.target.checked })}
              className="accent-signal-cyan"
            />
            Simulate offline capture (mark QUEUED_LOCAL until reconnection flush)
          </label>

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => sendGatewayPacket()} className="btn-primary text-xs">
              <Send className="h-3.5 w-3.5" />
              Send Test Packet
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => sendGatewayPacket(`EVT-HW-${Date.now().toString().slice(-5)}`)}
              className="btn-ghost text-xs"
            >
              Send Fresh Event ID
            </button>
            <button type="button" disabled={busy} onClick={sendSensorHeartbeat} className="btn-ghost text-xs">
              Post Sensor Heartbeat
            </button>
          </div>

          {testResult && (
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 font-mono text-xs text-emerald-200">
              {testResult}
            </div>
          )}
        </section>

        {/* GPIO Pinout Quick Reference */}
        <section className="glass-card p-5 lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-white">ESP32 Wiring Quick Reference</h2>
          <p className="text-xs text-slate-400">
            Full diagrams & firmware in <code className="text-signal-cyan">hardware/</code>
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-2">Module Pin</th>
                  <th className="py-2">ESP32 GPIO</th>
                  <th className="py-2">Node</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-slate-200">
                <tr><td className="py-1.5">SX127x SCK/MISO/MOSI</td><td>18 / 19 / 23</td><td>A & B</td></tr>
                <tr><td className="py-1.5">SX127x NSS / RST / DIO0</td><td>5 / 14 / 26</td><td>A & B</td></tr>
                <tr><td className="py-1.5">NEO-6M GPS TX → RX</td><td>16 (RX2) / 17</td><td>Node A</td></tr>
                <tr><td className="py-1.5">SOS Button (to GND)</td><td>GPIO 27</td><td>Node A</td></tr>
                <tr><td className="py-1.5">Status LED / Buzzer</td><td>GPIO 2 / 25</td><td>Node A</td></tr>
                <tr><td className="py-1.5">OLED SDA / SCL (opt.)</td><td>GPIO 21 / 22</td><td>A & B</td></tr>
              </tbody>
            </table>
          </div>
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-[11px] text-amber-200">
            <strong>Regulatory Note:</strong> SX127x power MUST be 3.3V only (never 5V). Frequency is NOT hardcoded — set <code>RESQ_LORA_FREQ_HZ</code> to your region&apos;s licensed/unlicensed ISM band before flashing.
          </div>
          {sensors[0] && (
            <div className="text-[11px] text-slate-400 pt-1">
              Latest telemetry: {sensors[0].device_id} · {sensors[0].water_level_cm ?? "—"} cm water · {sensors[0].temperature_c ?? "—"}°C
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
