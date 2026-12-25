-- =====================================================================
-- ResQMesh X — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- "When Networks Fail, ResQMesh Connects Lives."
-- Run this script in the Supabase SQL Editor.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFILES (extends auth.users with RBAC role)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Operator',
  role text not null default 'viewer'
    check (role in ('admin', 'commander', 'rescuer', 'viewer')),
  organization text default 'ResQMesh Response Unit',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. DEVICES (Physical Node A & B + Virtual Simulation Nodes)
-- ---------------------------------------------------------------------
create table if not exists public.devices (
  id text primary key,
  name text not null,
  role text not null check (role in ('TRANSMITTER', 'GATEWAY', 'VIRTUAL_NODE')),
  source_type text not null check (source_type in ('HARDWARE', 'SIMULATION')),
  status text not null default 'OFFLINE'
    check (status in ('ONLINE', 'OFFLINE', 'DEGRADED', 'MAINTENANCE')),
  battery_pct integer check (battery_pct between 0 and 100),
  gps_fix boolean not null default false,
  wifi_connected boolean not null default false,
  latitude double precision,
  longitude double precision,
  last_rssi integer,
  last_snr double precision,
  last_event_id text,
  last_seen timestamptz,
  firmware_version text default '1.0.0',
  pending_queue_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. EMERGENCY ALERTS (Unique event_id ensures idempotent uploads)
-- ---------------------------------------------------------------------
create table if not exists public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  seq_num integer not null default 1,
  device_id text not null references public.devices (id) on delete restrict,
  gateway_id text references public.devices (id) on delete set null,
  source_type text not null check (source_type in ('HARDWARE', 'SIMULATION', 'WEB_COMMAND')),
  category text not null
    check (category in ('MEDICAL', 'FLOOD_RESCUE', 'FIRE', 'STRUCTURAL_COLLAPSE', 'TRAPPED', 'SUPPLIES', 'GENERAL_SOS')),
  title text not null,
  description text not null default '',
  language text not null default 'en' check (language in ('en', 'ta')),
  template_id text,
  reported_severity integer not null default 3 check (reported_severity between 1 and 5),
  affected_people integer not null default 1 check (affected_people >= 1),
  environmental_conditions text not null default 'Unknown',
  hazard_notes text not null default '',
  ai_priority text not null check (ai_priority in ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  ai_score integer not null check (ai_score between 0 and 100),
  ai_explanation text not null,
  ai_factors jsonb not null default '[]'::jsonb,
  override_priority text check (override_priority in ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  human_reviewed boolean not null default false,
  reviewed_by text,
  reviewed_at timestamptz,
  review_notes text not null default '',
  status text not null default 'ACTIVE'
    check (status in ('ACTIVE', 'ACKNOWLEDGED', 'ASSIGNED', 'RESOLVED', 'CANCELLED')),
  ack_status text not null default 'PENDING'
    check (ack_status in ('PENDING', 'ACK_SENT', 'ACK_CONFIRMED', 'FAILED')),
  sync_status text not null default 'SYNCED'
    check (sync_status in ('QUEUED_LOCAL', 'RETRYING', 'SYNCED', 'FAILED')),
  latitude double precision not null,
  longitude double precision not null,
  gps_valid boolean not null default true,
  checksum_crc16 text,
  checksum_valid boolean not null default true,
  scenario_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_alerts_status on public.emergency_alerts (status);
create index if not exists idx_alerts_source on public.emergency_alerts (source_type);
create index if not exists idx_alerts_created_at on public.emergency_alerts (created_at desc);
create index if not exists idx_alerts_event_id on public.emergency_alerts (event_id);

-- ---------------------------------------------------------------------
-- 4. MESSAGES (LoRa / Gateway communication logs & duplicate tracking)
-- ---------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  seq_num integer not null default 1,
  sender_device text not null,
  receiver_device text not null,
  source_type text not null check (source_type in ('HARDWARE', 'SIMULATION', 'WEB_COMMAND')),
  direction text not null check (direction in ('UPLINK_LORA', 'ACK_DOWNLINK', 'GATEWAY_CLOUD', 'SIMULATED_TX')),
  tx_status text not null check (tx_status in ('SENT', 'RECEIVED', 'DUPLICATE_DROPPED', 'CHECKSUM_FAILED', 'FAILED')),
  ack_status text not null check (ack_status in ('PENDING', 'ACK_SENT', 'ACK_CONFIRMED', 'NOT_REQUIRED')),
  sync_status text not null check (sync_status in ('QUEUED_LOCAL', 'RETRYING', 'SYNCED', 'FAILED')),
  rssi integer,
  snr double precision,
  payload_bytes integer not null default 0,
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_event_id on public.messages (event_id);
create index if not exists idx_messages_created_at on public.messages (created_at desc);

-- ---------------------------------------------------------------------
-- 5. SENSOR DATA (Telemetry & environmental sensor readings)
-- ---------------------------------------------------------------------
create table if not exists public.sensor_data (
  id uuid primary key default gen_random_uuid(),
  device_id text not null references public.devices (id) on delete cascade,
  source_type text not null check (source_type in ('HARDWARE', 'SIMULATION')),
  battery_pct integer check (battery_pct between 0 and 100),
  battery_voltage double precision,
  water_level_cm double precision,
  temperature_c double precision,
  humidity_pct double precision,
  rssi integer,
  snr double precision,
  gps_satellites integer,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_sensor_device_time on public.sensor_data (device_id, recorded_at desc);

-- ---------------------------------------------------------------------
-- 6. RESCUE TEAMS
-- ---------------------------------------------------------------------
create table if not exists public.rescue_teams (
  id text primary key,
  name text not null,
  specialty text not null
    check (specialty in ('FLOOD_WATER', 'MEDICAL_EMS', 'SEARCH_RESCUE', 'FIRE_HAZMAT', 'LOGISTICS')),
  availability text not null default 'AVAILABLE'
    check (availability in ('AVAILABLE', 'DEPLOYED', 'OFF_DUTY')),
  members_count integer not null default 4 check (members_count >= 1),
  contact_channel text not null default 'VHF-CH-4',
  resources text[] not null default '{}',
  latitude double precision not null,
  longitude double precision not null,
  source_type text not null default 'WEB_COMMAND' check (source_type in ('HARDWARE', 'SIMULATION', 'WEB_COMMAND')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. RESCUE ASSIGNMENTS
-- ---------------------------------------------------------------------
create table if not exists public.rescue_assignments (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.emergency_alerts (id) on delete cascade,
  event_id text not null,
  team_id text not null references public.rescue_teams (id) on delete cascade,
  status text not null default 'ASSIGNED'
    check (status in ('ASSIGNED', 'ACKNOWLEDGED', 'EN_ROUTE', 'ON_SCENE', 'COMPLETED', 'CANCELLED')),
  notes text default '',
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_assignments_alert on public.rescue_assignments (alert_id);
create index if not exists idx_assignments_team on public.rescue_assignments (team_id);

-- ---------------------------------------------------------------------
-- 8. EVENT SYNC (Store-and-forward reconciliation ledger)
-- ---------------------------------------------------------------------
create table if not exists public.event_sync (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  gateway_id text not null references public.devices (id) on delete cascade,
  attempts integer not null default 1,
  sync_status text not null check (sync_status in ('QUEUED_LOCAL', 'RETRYING', 'SYNCED', 'FAILED')),
  last_error text,
  first_queued_at timestamptz not null default now(),
  synced_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 9. DISASTER SCENARIOS (ResQVision Digital Twin)
-- ---------------------------------------------------------------------
create table if not exists public.disaster_scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  hazard_type text not null check (hazard_type in ('FLOOD', 'CYCLONE', 'EARTHQUAKE', 'LANDSLIDE')),
  status text not null default 'IDLE' check (status in ('IDLE', 'RUNNING', 'PAUSED', 'COMPLETED')),
  severity_level integer not null default 3 check (severity_level between 1 and 5),
  center_lat double precision not null,
  center_lng double precision not null,
  radius_meters integer not null default 1800,
  network_outage_active boolean not null default false,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 10. SIMULATION EVENTS (Timeline events for Digital Twin)
-- ---------------------------------------------------------------------
create table if not exists public.simulation_events (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid references public.disaster_scenarios (id) on delete cascade,
  event_type text not null,
  label text not null,
  details text default '',
  is_simulated boolean not null default true check (is_simulated = true),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- Note: Server-side API routes use SUPABASE_SERVICE_ROLE_KEY strictly
-- on the server after verifying gateway token or user session.
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.emergency_alerts enable row level security;
alter table public.messages enable row level security;
alter table public.sensor_data enable row level security;
alter table public.rescue_teams enable row level security;
alter table public.rescue_assignments enable row level security;
alter table public.event_sync enable row level security;
alter table public.disaster_scenarios enable row level security;
alter table public.simulation_events enable row level security;

-- Helper function: fetch current user role safely
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles: users read/update their own profile; admins manage all
create policy "profiles_select_self_or_admin" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Authenticated read policies for operational tables
create policy "devices_auth_read" on public.devices
  for select using (auth.role() = 'authenticated');
create policy "devices_admin_write" on public.devices
  for all using (public.current_user_role() in ('admin', 'commander'));

create policy "alerts_auth_read" on public.emergency_alerts
  for select using (auth.role() = 'authenticated');
create policy "alerts_operator_insert" on public.emergency_alerts
  for insert with check (public.current_user_role() in ('admin', 'commander', 'rescuer'));
create policy "alerts_operator_update" on public.emergency_alerts
  for update using (public.current_user_role() in ('admin', 'commander', 'rescuer'));

create policy "messages_auth_read" on public.messages
  for select using (auth.role() = 'authenticated');
create policy "sensor_auth_read" on public.sensor_data
  for select using (auth.role() = 'authenticated');

create policy "teams_auth_read" on public.rescue_teams
  for select using (auth.role() = 'authenticated');
create policy "teams_commander_write" on public.rescue_teams
  for all using (public.current_user_role() in ('admin', 'commander'));

create policy "assignments_auth_read" on public.rescue_assignments
  for select using (auth.role() = 'authenticated');
create policy "assignments_operator_write" on public.rescue_assignments
  for all using (public.current_user_role() in ('admin', 'commander', 'rescuer'));

create policy "sync_auth_read" on public.event_sync
  for select using (auth.role() = 'authenticated');
create policy "scenarios_auth_read" on public.disaster_scenarios
  for select using (auth.role() = 'authenticated');
create policy "sim_events_auth_read" on public.simulation_events
  for select using (auth.role() = 'authenticated');

-- Enable Realtime publications for live Command Center updates
alter publication supabase_realtime add table public.emergency_alerts;
alter publication supabase_realtime add table public.devices;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.rescue_assignments;

-- ---------------------------------------------------------------------
-- SEED DATA (2 Physical Prototype Nodes + 2 Virtual Simulation Nodes)
-- ---------------------------------------------------------------------
insert into public.devices (id, name, role, source_type, status, battery_pct, gps_fix, wifi_connected, latitude, longitude, last_rssi, last_snr, firmware_version)
values
  ('NODE-A-TX-01', 'Node A — SOS Field Transmitter', 'TRANSMITTER', 'HARDWARE', 'ONLINE', 84, true, false, 13.0827, 80.2707, -78, 8.2, '1.0.0-esp32'),
  ('NODE-B-GW-01', 'Node B — LoRa Wi-Fi Gateway', 'GATEWAY', 'HARDWARE', 'ONLINE', 96, false, true, 13.0856, 80.2752, -78, 8.2, '1.0.0-esp32'),
  ('VNODE-C-SIM', 'Virtual Node C (Digital Twin)', 'VIRTUAL_NODE', 'SIMULATION', 'ONLINE', 68, true, false, 13.0762, 80.2624, -92, 4.1, 'sim-2.0'),
  ('VNODE-D-SIM', 'Virtual Node D (Digital Twin)', 'VIRTUAL_NODE', 'SIMULATION', 'OFFLINE', 22, false, false, 13.0908, 80.2588, -114, -3.5, 'sim-2.0')
on conflict (id) do nothing;

insert into public.rescue_teams (id, name, specialty, availability, members_count, contact_channel, resources, latitude, longitude, source_type)
values
  ('TEAM-ALPHA', 'Alpha Water Rescue Unit', 'FLOOD_WATER', 'AVAILABLE', 6, 'VHF-CH-2', array['Inflatable Boat', 'Life Jackets x12', 'Throw Bags', 'First Aid'], 13.0880, 80.2790, 'WEB_COMMAND'),
  ('TEAM-BRAVO', 'Bravo Rapid EMS Squad', 'MEDICAL_EMS', 'AVAILABLE', 4, 'VHF-CH-5', array['Trauma Kit', 'AED', 'Portable O2', 'Stretcher'], 13.0795, 80.2665, 'WEB_COMMAND'),
  ('TEAM-CHARLIE', 'Charlie Urban SAR Team', 'SEARCH_RESCUE', 'DEPLOYED', 8, 'VHF-CH-7', array['Thermal Cam', 'Hydraulic Cutter', 'Drone', 'Rope Kit'], 13.0842, 80.2602, 'WEB_COMMAND')
on conflict (id) do nothing;
