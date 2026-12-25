-- Migration 0001: Initial ResQMesh X schema
-- Includes bilingual SOS fields, explainable AI factors, and human-review columns.

create extension if not exists "pgcrypto";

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

create table if not exists public.simulation_events (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid references public.disaster_scenarios (id) on delete cascade,
  event_type text not null,
  label text not null,
  details text default '',
  is_simulated boolean not null default true check (is_simulated = true),
  created_at timestamptz not null default now()
);
