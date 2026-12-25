# ResQMesh X — Intelligent Disaster Response Platform

> **"When Networks Fail, ResQMesh Connects Lives."**

Offline-first emergency communication & disaster response hackathon prototype built with **Next.js 15, React, TypeScript, Tailwind CSS, Leaflet + OpenStreetMap, Supabase PostgreSQL/Realtime, and two physical ESP32 + SX127x LoRa nodes**.

> **Important Prototype & Scope Notice:**
> - Physical hardware uses **two ESP32 + LoRa nodes** (`NODE-A-TX-01` → `NODE-B-GW-01`). **Two nodes form a single-hop point-to-point link — NOT a multi-hop mesh network.**
> - Virtual nodes (`VNODE-C-SIM`, `VNODE-D-SIM`, plus simulated relay nodes `E` & `F` on `/network`) are clearly labeled **SIMULATION ONLY**.
> - This project is **not** a certified emergency communication service.

---

## Core Modules & Pages

| Route | Module | Capabilities |
|---|---|---|
| `/` | Landing Page | Branding, problem/solution, 5 signature innovations, 2-node architecture |
| `/dashboard` | Command Center | Live KPIs, AI priority chart, node status, recent activity feed |
| `/sos` | Emergency SOS | **Tamil / English (`தமிழ் / EN`) SOS templates**, GPS capture, transparent AI factor breakdown, **human review / commander priority override**, ACK & sync status |
| `/map` | Live Disaster Map | Leaflet + OpenStreetMap dark tactical map, layer toggles, **Flood / Cyclone / Landslide** hazard overlays, click-to-place simulated SOS |
| `/network` | Decentralized Node Network | **Physical 2-node single-hop link** vs. interactive **simulated multi-hop relay topology** (click relays to simulate failure & alternate routing) |
| `/hardware` | Hardware & Testing Lab | Node A & B telemetry, live `/api/device/events` tester, CRC-16 validation, duplicate drop test, pinout |
| `/rescue` | Rescue Coordination | Register teams, toggle availability, assign to alerts, advance mission statuses |
| `/simulation` | ResQVision Digital Twin | **Flood, Cyclone & Landslide** simulated scenarios, outage toggle, virtual SOS generator, store-and-forward queue flush |
| `/logs` | Comm & Sync Logs | Full audit trail of LoRa uplinks, ACKs, CRC failures, duplicates dropped & sync status |
| `/admin` | Admin Panel | Storage mode, security posture, RBAC matrix, device registry & JSON export |

---

## API Routes

- `POST /api/device/events` — Authenticated ESP32 Node B gateway ingestion (timing-safe `x-gateway-token`, Zod validated, **CRC-16 mismatch rejection with HTTP 422**, rate-limited, idempotent by `event_id`)
- `GET / POST /api/alerts` — Retrieve or create alerts (RBAC-checked when Supabase Auth is configured)
- `GET / PATCH /api/alerts/[id]` — Fetch or update alert status, ACK, **human review confirmation, or commander priority override**
- `GET /api/devices` — Device health & connectivity status
- `GET / POST /api/sensors` — Sensor telemetry ingestion (gateway token protected)
- `POST /api/simulation/sos` — Clearly labeled simulated SOS alert generator (Flood, Cyclone & Landslide templates)
- `GET / POST /api/simulation/scenario` — Switch between Flood / Cyclone / Landslide presets, toggle outage, flush queue
- `GET /api/dashboard/stats` — Aggregated command center metrics
- `GET / POST / PATCH /api/rescue-teams` — Rescue unit registry & availability
- `GET / POST / PATCH /api/assignments` — Rescue assignments & progression
- `GET /api/logs` — Communication & synchronization audit log

---

## Staged Build & Verification Guide

### Stage 1 — Frontend Simulation (Zero Config)
```bash
cd resqmesh-x
npm install
cp .env.example .env.local
npm test          # Core logic: CRC-16 vector, Tamil/EN templates, priority scoring
npm run typecheck # TypeScript strict check
npm run lint      # ESLint check
npm run build     # Production Next.js build
npm run dev       # Start local server on http://localhost:3000
```
Test `/sos` (Tamil/English templates + human review override), `/simulation` (Flood, Cyclone, Landslide presets), `/map` (hazard overlays), and `/network` (simulated failover relays).

### Stage 2 — Supabase Database, Migrations & RLS
Run the versioned SQL migrations in order (via Supabase CLI or SQL Editor):
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) — 10 tables incl. bilingual SOS & human review columns
2. [`supabase/migrations/0002_rls_and_roles.sql`](supabase/migrations/0002_rls_and_roles.sql) — RLS policies, RBAC role helper, least-privilege signup trigger & Realtime
3. [`supabase/migrations/0003_seed_data.sql`](supabase/migrations/0003_seed_data.sql) — Physical Node A/B, virtual nodes, rescue teams & Flood/Cyclone/Landslide presets

*(Convenience combined script also kept at [`supabase/schema.sql`](supabase/schema.sql).)*

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, **server-only** `SUPABASE_SERVICE_ROLE_KEY`, and `RESQ_GATEWAY_TOKEN` in `.env.local` (never prefix secrets with `NEXT_PUBLIC_`).

### Stage 3 — Hardware Gateway & TLS Certificate Validation
See [`hardware/HARDWARE_GUIDE.md`](hardware/HARDWARE_GUIDE.md) for wiring diagrams, GPIO tables, power notes, packet CRC-16 format, and bench tests.
- Node A Firmware: [`hardware/node_a_transmitter/node_a_transmitter.ino`](hardware/node_a_transmitter/node_a_transmitter.ino)
- Node B Firmware: [`hardware/node_b_gateway/node_b_gateway.ino`](hardware/node_b_gateway/node_b_gateway.ino)
  - Copy `secrets.example.h` → `secrets.h` for both nodes.
  - Set a **region-compliant** `RESQ_LORA_FREQ_HZ` and `RESQ_LORA_TX_POWER` (compile fails if left `0`).
  - Paste your HTTPS host's **Root CA PEM** into `RESQ_ROOT_CA_PEM` and set `RESQ_ROOT_CA_CONFIGURED 1` (`setInsecure()` is **not** used; NTP sync validates cert expiry dates).

### Stage 4 — Offline Recovery & Deduplication Test
1. Disconnect Node B's Wi-Fi hotspot; confirm Serial prints `[WIFI] Offline`.
2. Press Node A's SOS button twice; verify Node B sends LoRa ACK, persists packets in LittleFS (`/queue.jsonl`), and drops duplicate `event_id`s.
3. Reconnect hotspot; verify Node B flushes queued events over verified HTTPS and deletes local records **only** after HTTP 200/201 confirmation.
4. In `/hardware`, test sending the same `event_id` twice (`duplicate=true` + `DUPLICATE_DROPPED` log) and test a tampered CRC-16 (HTTP `422` + `CHECKSUM_FAILED` log).

### Stage 5 — Vercel Deployment
1. Push `resqmesh-x/` to GitHub.
2. Open [vercel.com](https://vercel.com) → **Add New Project** → import the repository.
3. Add Environment Variables under **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Server-only)
   - `RESQ_GATEWAY_TOKEN` (Server-only random 32-byte hex secret)
   - `STRICT_API_AUTH=true` (recommended for production)
   - `ALLOW_DEMO_LAB_BYPASS=false` (recommended for production)
   - `ALLOW_UNAUTH_DEMO_MUTATIONS=false` (recommended for production)
4. Click **Deploy**, then update `API_EVENTS_URL` and `RESQ_ROOT_CA_PEM` in `hardware/node_b_gateway/secrets.h`.
