-- Migration 0003: Seed physical prototype nodes (A & B), virtual simulation nodes,
-- rescue teams, and simulated disaster scenarios (Flood, Cyclone, Landslide).

insert into public.devices (id, name, role, source_type, status, battery_pct, gps_fix, wifi_connected, latitude, longitude, last_rssi, last_snr, firmware_version)
values
  ('NODE-A-TX-01', 'Node A — SOS Field Transmitter', 'TRANSMITTER', 'HARDWARE', 'ONLINE', 84, true, false, 13.0827, 80.2707, -78, 8.2, '1.1.0-esp32-tls'),
  ('NODE-B-GW-01', 'Node B — LoRa Wi-Fi Gateway', 'GATEWAY', 'HARDWARE', 'ONLINE', 96, false, true, 13.0856, 80.2752, -78, 8.2, '1.1.0-esp32-tls'),
  ('VNODE-C-SIM', 'Virtual Node C (Digital Twin)', 'VIRTUAL_NODE', 'SIMULATION', 'ONLINE', 68, true, false, 13.0762, 80.2624, -92, 4.1, 'sim-2.0'),
  ('VNODE-D-SIM', 'Virtual Node D (Digital Twin)', 'VIRTUAL_NODE', 'SIMULATION', 'OFFLINE', 22, false, false, 13.0908, 80.2588, -114, -3.5, 'sim-2.0')
on conflict (id) do nothing;

insert into public.rescue_teams (id, name, specialty, availability, members_count, contact_channel, resources, latitude, longitude, source_type)
values
  ('TEAM-ALPHA', 'Alpha Water Rescue Unit', 'FLOOD_WATER', 'AVAILABLE', 6, 'VHF-CH-2', array['Inflatable Boat', 'Life Jackets x12', 'Throw Bags', 'First Aid'], 13.0880, 80.2790, 'WEB_COMMAND'),
  ('TEAM-BRAVO', 'Bravo Rapid EMS Squad', 'MEDICAL_EMS', 'AVAILABLE', 4, 'VHF-CH-5', array['Trauma Kit', 'AED', 'Portable O2', 'Stretcher'], 13.0795, 80.2665, 'WEB_COMMAND'),
  ('TEAM-CHARLIE', 'Charlie Urban SAR Team', 'SEARCH_RESCUE', 'DEPLOYED', 8, 'VHF-CH-7', array['Thermal Cam', 'Hydraulic Cutter', 'Drone', 'Rope Kit'], 13.0842, 80.2602, 'WEB_COMMAND')
on conflict (id) do nothing;

insert into public.disaster_scenarios (name, hazard_type, status, severity_level, center_lat, center_lng, radius_meters, network_outage_active)
values
  ('[SIMULATED] Urban Flood Zone — Sector 4 Digital Twin', 'FLOOD', 'PAUSED', 3, 13.0825, 80.2665, 1750, false),
  ('[SIMULATED] Coastal Cyclone Landfall — Corridor B Digital Twin', 'CYCLONE', 'IDLE', 4, 13.0865, 80.2785, 3200, false),
  ('[SIMULATED] Slope Failure & Landslide — Ridge Zone Digital Twin', 'LANDSLIDE', 'IDLE', 4, 13.0745, 80.2565, 1200, false);
