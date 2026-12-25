-- Migration 0002: Row Level Security (RLS), RBAC helpers, Auth trigger & Realtime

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

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Automatically provision a least-privilege 'viewer' profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Operator'),
    'viewer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Profiles: self read/update (cannot self-escalate role); admin manages all
create policy "profiles_select_self_or_admin" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "profiles_update_self_safe" on public.profiles
  for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );
create policy "profiles_admin_all" on public.profiles
  for all using (public.current_user_role() = 'admin');

-- Devices
create policy "devices_auth_read" on public.devices
  for select using (auth.role() = 'authenticated');
create policy "devices_commander_write" on public.devices
  for all using (public.current_user_role() in ('admin', 'commander'));

-- Emergency Alerts
create policy "alerts_auth_read" on public.emergency_alerts
  for select using (auth.role() = 'authenticated');
create policy "alerts_operator_insert" on public.emergency_alerts
  for insert with check (public.current_user_role() in ('admin', 'commander', 'rescuer'));
create policy "alerts_operator_update" on public.emergency_alerts
  for update using (public.current_user_role() in ('admin', 'commander', 'rescuer'));

-- Messages, Sensor Data, Sync Ledger (read-only for authenticated operators; written by server service_role)
create policy "messages_auth_read" on public.messages
  for select using (auth.role() = 'authenticated');
create policy "sensor_auth_read" on public.sensor_data
  for select using (auth.role() = 'authenticated');
create policy "sync_auth_read" on public.event_sync
  for select using (auth.role() = 'authenticated');

-- Rescue Teams & Assignments
create policy "teams_auth_read" on public.rescue_teams
  for select using (auth.role() = 'authenticated');
create policy "teams_commander_write" on public.rescue_teams
  for all using (public.current_user_role() in ('admin', 'commander'));

create policy "assignments_auth_read" on public.rescue_assignments
  for select using (auth.role() = 'authenticated');
create policy "assignments_operator_write" on public.rescue_assignments
  for all using (public.current_user_role() in ('admin', 'commander', 'rescuer'));

-- Scenarios & Simulation Events
create policy "scenarios_auth_read" on public.disaster_scenarios
  for select using (auth.role() = 'authenticated');
create policy "scenarios_commander_write" on public.disaster_scenarios
  for all using (public.current_user_role() in ('admin', 'commander'));

create policy "sim_events_auth_read" on public.simulation_events
  for select using (auth.role() = 'authenticated');

-- Enable Realtime subscriptions for live dashboards
alter publication supabase_realtime add table public.emergency_alerts;
alter publication supabase_realtime add table public.devices;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.rescue_assignments;
