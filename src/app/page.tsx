import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Brain,
  Cpu,
  MapPin,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Users,
  Waves,
  WifiOff,
} from "lucide-react";

const INNOVATIONS = [
  {
    code: "01",
    name: "ResQLink",
    subtitle: "Offline-First Communication",
    desc: "ESP32 + SX127x LoRa emergency link with unique event IDs, CRC-16 validation, ACK/retry, duplicate filtering, and persistent LittleFS store-and-forward sync.",
    icon: WifiOff,
    accent: "text-signal-cyan border-signal-cyan/30 bg-signal-cyan/10",
  },
  {
    code: "02",
    name: "ResQIntelligence",
    subtitle: "Explainable AI Priority",
    desc: "Transparent scoring engine analyzes severity, affected count, elapsed time, and hazard notes — always requiring human commander sign-off.",
    icon: Brain,
    accent: "text-amber-300 border-amber-400/30 bg-amber-500/10",
  },
  {
    code: "03",
    name: "ResQVision",
    subtitle: "Disaster Digital Twin",
    desc: "Interactive flood simulation with virtual nodes C & D, simulated outages, queue replay, and clearly labeled non-hardware timeline events.",
    icon: Waves,
    accent: "text-purple-300 border-purple-400/30 bg-purple-500/10",
  },
  {
    code: "04",
    name: "ResQHealth",
    subtitle: "Device Health Telemetry",
    desc: "Live battery percentage, GPS lock state, RSSI/SNR link quality, Wi-Fi gateway uptime, and pending offline queue depth across Node A & B.",
    icon: Activity,
    accent: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10",
  },
  {
    code: "05",
    name: "ResQCoord",
    subtitle: "Rescue Team Coordination",
    desc: "Assign available water, EMS, or SAR teams to prioritized alerts with status progression from Assigned to On-Scene and Completed.",
    icon: Users,
    accent: "text-rose-300 border-signal-red/30 bg-signal-red/10",
  },
];

const FLOW_STEPS = [
  "SOS Button Press (Node A)",
  "NEO-6M GPS Lock & Event ID",
  "LoRa Packet TX + CRC-16",
  "Node B Validate & Dedup",
  "LittleFS Local Queue + ACK",
  "Wi-Fi Sync → Supabase & Map",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 bg-grid-pattern bg-[size:48px_48px]">
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-navy-950/70 via-navy-950/90 to-navy-950" />

      {/* Header */}
      <header className="relative z-20 border-b border-white/10 bg-navy-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-signal-red to-rose-600 shadow-glowRed">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-wide text-white">
              RESQMESH <span className="text-signal-cyan">X</span>
            </span>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <a href="#problem" className="hover:text-signal-cyan transition">Problem</a>
            <a href="#innovations" className="hover:text-signal-cyan transition">Innovations</a>
            <a href="#architecture" className="hover:text-signal-cyan transition">Hardware</a>
            <Link href="/network" className="hover:text-signal-cyan transition">Node Network</Link>
            <Link href="/map" className="hover:text-signal-cyan transition">Live Map</Link>
          </nav>
          <Link href="/dashboard" className="btn-primary">
            Open Command Center
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-signal-cyan/30 bg-signal-cyan/10 px-3.5 py-1 text-xs font-semibold text-signal-cyan">
              <span className="h-2 w-2 rounded-full bg-signal-cyan animate-pulse" />
              ESP32 + LoRa + GPS + Explainable AI + Digital Twin
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              When Networks Fail,{" "}
              <span className="bg-gradient-to-r from-signal-cyan via-sky-300 to-blue-400 bg-clip-text text-transparent">
                ResQMesh Connects Lives.
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              ResQMesh X is an offline-first intelligent emergency communication and
              disaster response platform combining two physical ESP32-LoRa field nodes,
              persistent store-and-forward synchronization, explainable AI priority
              scoring, a live Leaflet disaster map, and coordinated rescue dispatch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/dashboard" className="btn-danger px-6 py-3 text-base">
                <ShieldAlert className="h-5 w-5" />
                Get Started — Command Center
              </Link>
              <Link href="/map" className="btn-ghost px-6 py-3 text-base">
                <MapPin className="h-5 w-5 text-signal-cyan" />
                Live Disaster Map
              </Link>
              <Link href="/hardware" className="btn-ghost px-5 py-3 text-base">
                <Cpu className="h-5 w-5 text-emerald-400" />
                Hardware Testing Lab
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Idempotent Gateway API & RLS
              </div>
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-signal-cyan" />
                2 Real Physical Nodes (A & B)
              </div>
              <div className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-purple-400" />
                Clear Hardware vs. Simulation Labeling
              </div>
            </div>
          </div>

          {/* Right Live Telemetry Preview Card */}
          <div className="lg:col-span-5">
            <div className="glass-card p-6 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-signal-cyan/10 blur-3xl" />
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-bold uppercase tracking-widest text-signal-cyan">
                  Offline-First Pipeline
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  PROTOTYPE READY
                </span>
              </div>
              <ol className="mt-4 space-y-2.5">
                {FLOW_STEPS.map((step, idx) => (
                  <li
                    key={step}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-navy-950/80 px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-signal-cyan/15 font-mono text-xs font-bold text-signal-cyan">
                      0{idx + 1}
                    </span>
                    <span className="text-slate-200">{step}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-2.5">
                  <p className="text-lg font-extrabold text-emerald-300">2</p>
                  <p className="text-[10px] uppercase text-slate-400">Real Nodes</p>
                </div>
                <div className="rounded-xl border border-purple-400/20 bg-purple-500/10 p-2.5">
                  <p className="text-lg font-extrabold text-purple-300">2</p>
                  <p className="text-[10px] uppercase text-slate-400">Virtual Twins</p>
                </div>
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-2.5">
                  <p className="text-lg font-extrabold text-signal-cyan">10</p>
                  <p className="text-[10px] uppercase text-slate-400">SQL Tables</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section id="problem" className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="glass-card-red p-7">
            <p className="text-xs font-bold uppercase tracking-widest text-signal-red">
              The Disaster Communication Problem
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">
              Cell towers go dark in the first critical minutes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Floods, cyclones, and earthquakes knock out cellular backhaul, power grids,
              and internet access exactly when survivors need to transmit GPS locations
              and emergency conditions. Unstructured messages overwhelm responders and
              drop without delivery confirmation.
            </p>
          </div>
          <div className="glass-card p-7 border-cyan-400/30">
            <p className="text-xs font-bold uppercase tracking-widest text-signal-cyan">
              The ResQMesh X Solution
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">
              Resilient local LoRa link + store-and-forward command hub
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Node A transmits GPS-stamped SOS packets directly to Node B Gateway over
              regulation-compliant LoRa radio. Node B validates CRC-16 checksums,
              deduplicates packets, sends ACKs, persists alerts locally in LittleFS when
              offline, and idempotently synchronizes to Supabase the moment Wi-Fi returns.
            </p>
          </div>
        </div>
      </section>

      {/* Five Signature Innovations */}
      <section id="innovations" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-signal-cyan">
            Five Signature Innovations
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            Engineered for resilience, transparency, and rapid dispatch
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {INNOVATIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.code} className="glass-card p-6 hover:border-signal-cyan/40 transition">
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs text-slate-500">INNOVATION {item.code}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-white">{item.name}</h3>
                <p className="text-xs font-semibold text-signal-cyan">{item.subtitle}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Node Hardware Architecture */}
      <section id="architecture" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="glass-card p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Two-Node Physical Prototype (No False Multi-Hop Claims)
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">
                ESP32 + SX127x LoRa + NEO-6M GPS Hardware Architecture
              </h2>
            </div>
            <Link href="/hardware" className="btn-ghost">
              Inspect Pinout & Test Gateway
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-400/25 bg-navy-950/80 p-5">
              <p className="font-mono text-xs font-bold text-emerald-400">NODE A — TRANSMITTER</p>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
                <li>• ESP32 DevKit V1 + SX127x LoRa</li>
                <li>• NEO-6M GPS receiver (UART2)</li>
                <li>• SOS push button + LED + buzzer</li>
                <li>• Optional SSD1306 I2C OLED</li>
                <li>• CRC-16, ACK wait & retry loop</li>
              </ul>
            </div>
            <div className="flex flex-col items-center justify-center rounded-xl border border-signal-cyan/25 bg-navy-950/80 p-5 text-center">
              <Radio className="h-10 w-10 text-signal-cyan" />
              <p className="mt-3 text-sm font-bold text-white">Point-to-Point LoRa Link</p>
              <p className="mt-1 text-xs text-slate-400">
                Region-specific ISM frequency configured via explicit firmware macro.
                JSON packet + CRC-16 + ACK downlink.
              </p>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-navy-950/80 p-5">
              <p className="font-mono text-xs font-bold text-signal-cyan">NODE B — GATEWAY</p>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
                <li>• ESP32 DevKit V1 + SX127x LoRa</li>
                <li>• Duplicate event_id ring buffer</li>
                <li>• LittleFS persistent offline queue</li>
                <li>• HTTPS + Root CA TLS &amp; gateway token</li>
                <li>• Deletes local item only after HTTP 2xx</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-navy-950/90 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-400 sm:px-6">
          <p>
            <strong className="text-white">ResQMesh X</strong> — Hackathon Prototype. Not a certified emergency communication service.
          </p>
          <div className="flex gap-4">
            <Link href="/dashboard" className="hover:text-signal-cyan">Dashboard</Link>
            <Link href="/sos" className="hover:text-signal-cyan">SOS</Link>
            <Link href="/rescue" className="hover:text-signal-cyan">Rescue</Link>
            <Link href="/simulation" className="hover:text-signal-cyan">Simulation</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
