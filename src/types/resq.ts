export type SourceType = "HARDWARE" | "SIMULATION" | "WEB_COMMAND";

export type DeviceRole = "TRANSMITTER" | "GATEWAY" | "VIRTUAL_NODE";

export type DeviceStatus = "ONLINE" | "OFFLINE" | "DEGRADED" | "MAINTENANCE";

export type AlertCategory =
  | "MEDICAL"
  | "FLOOD_RESCUE"
  | "FIRE"
  | "STRUCTURAL_COLLAPSE"
  | "TRAPPED"
  | "SUPPLIES"
  | "GENERAL_SOS";

export type PriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type AlertStatus =
  | "ACTIVE"
  | "ACKNOWLEDGED"
  | "ASSIGNED"
  | "RESOLVED"
  | "CANCELLED";

export type AckStatus = "PENDING" | "ACK_SENT" | "ACK_CONFIRMED" | "FAILED";

export type SyncStatus = "QUEUED_LOCAL" | "RETRYING" | "SYNCED" | "FAILED";

export type AssignmentStatus =
  | "ASSIGNED"
  | "ACKNOWLEDGED"
  | "EN_ROUTE"
  | "ON_SCENE"
  | "COMPLETED"
  | "CANCELLED";

export type TeamSpecialty =
  | "FLOOD_WATER"
  | "MEDICAL_EMS"
  | "SEARCH_RESCUE"
  | "FIRE_HAZMAT"
  | "LOGISTICS";

export type TeamAvailability = "AVAILABLE" | "DEPLOYED" | "OFF_DUTY";

export interface Device {
  id: string;
  name: string;
  role: DeviceRole;
  source_type: "HARDWARE" | "SIMULATION";
  status: DeviceStatus;
  battery_pct: number;
  gps_fix: boolean;
  wifi_connected: boolean;
  latitude: number;
  longitude: number;
  last_rssi: number | null;
  last_snr: number | null;
  last_event_id: string | null;
  last_seen: string | null;
  firmware_version: string;
  pending_queue_count: number;
}

export interface AIPriorityResult {
  priority: PriorityLevel;
  score: number;
  explanation: string;
  factors: Array<{
    label: string;
    points: number;
    detail: string;
  }>;
  humanReviewRequired: true;
  suggestedCategory?: AlertCategory;
}

export type LanguageCode = "en" | "ta";

export type PriorityFactor = {
  label: string;
  points: number;
  detail: string;
};

export interface EmergencyAlert {
  id: string;
  event_id: string;
  seq_num: number;
  device_id: string;
  gateway_id: string | null;
  source_type: SourceType;
  category: AlertCategory;
  title: string;
  description: string;
  language?: LanguageCode;
  template_id?: string | null;
  reported_severity: number;
  affected_people: number;
  environmental_conditions: string;
  hazard_notes: string;
  ai_priority: PriorityLevel;
  ai_score: number;
  ai_explanation: string;
  ai_factors?: PriorityFactor[];
  override_priority: PriorityLevel | null;
  human_reviewed?: boolean;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_notes?: string;
  status: AlertStatus;
  ack_status: AckStatus;
  sync_status: SyncStatus;
  latitude: number;
  longitude: number;
  gps_valid: boolean;
  checksum_crc16: string | null;
  checksum_valid: boolean;
  scenario_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommLog {
  id: string;
  event_id: string;
  seq_num: number;
  sender_device: string;
  receiver_device: string;
  source_type: SourceType;
  direction: "UPLINK_LORA" | "ACK_DOWNLINK" | "GATEWAY_CLOUD" | "SIMULATED_TX";
  tx_status:
    | "SENT"
    | "RECEIVED"
    | "DUPLICATE_DROPPED"
    | "CHECKSUM_FAILED"
    | "FAILED";
  ack_status: "PENDING" | "ACK_SENT" | "ACK_CONFIRMED" | "NOT_REQUIRED";
  sync_status: SyncStatus;
  rssi: number | null;
  snr: number | null;
  payload_bytes: number;
  notes: string;
  created_at: string;
}

export interface SensorReading {
  id: string;
  device_id: string;
  source_type: "HARDWARE" | "SIMULATION";
  battery_pct: number;
  battery_voltage: number | null;
  water_level_cm: number | null;
  temperature_c: number | null;
  humidity_pct: number | null;
  rssi: number | null;
  snr: number | null;
  gps_satellites: number | null;
  recorded_at: string;
}

export interface RescueTeam {
  id: string;
  name: string;
  specialty: TeamSpecialty;
  availability: TeamAvailability;
  members_count: number;
  contact_channel: string;
  resources: string[];
  latitude: number;
  longitude: number;
  source_type: SourceType;
  updated_at: string;
}

export interface RescueAssignment {
  id: string;
  alert_id: string;
  event_id: string;
  team_id: string;
  team_name?: string;
  status: AssignmentStatus;
  notes: string;
  assigned_at: string;
  acknowledged_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface DisasterScenario {
  id: string;
  name: string;
  hazard_type: "FLOOD" | "CYCLONE" | "EARTHQUAKE" | "LANDSLIDE";
  status: "IDLE" | "RUNNING" | "PAUSED" | "COMPLETED";
  severity_level: number;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  network_outage_active: boolean;
  started_at: string | null;
  updated_at: string;
}

export interface SimulationTimelineEvent {
  id: string;
  scenario_id: string;
  event_type: string;
  label: string;
  details: string;
  is_simulated: true;
  created_at: string;
}

export interface DashboardStats {
  totalAlerts: number;
  activeSosAlerts: number;
  criticalAlerts: number;
  hardwareAlerts: number;
  simulationAlerts: number;
  connectedDevices: number;
  offlineDevices: number;
  pendingSyncEvents: number;
  availableRescueTeams: number;
  totalRescueTeams: number;
  activeAssignments: number;
  duplicatePacketsDropped: number;
  storageMode: "supabase" | "demo-memory";
}
