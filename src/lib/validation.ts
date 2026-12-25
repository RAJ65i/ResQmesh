import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { NextResponse } from "next/server";

export const alertCategorySchema = z.enum([
  "MEDICAL",
  "FLOOD_RESCUE",
  "FIRE",
  "STRUCTURAL_COLLAPSE",
  "TRAPPED",
  "SUPPLIES",
  "GENERAL_SOS",
]);

export const prioritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);

export const alertStatusSchema = z.enum([
  "ACTIVE",
  "ACKNOWLEDGED",
  "ASSIGNED",
  "RESOLVED",
  "CANCELLED",
]);

export const deviceEventSchema = z.object({
  event_id: z.string().min(4).max(80).regex(/^[A-Za-z0-9_-]+$/),
  seq_num: z.number().int().min(1).max(10_000_000).default(1),
  device_id: z.string().min(2).max(50).regex(/^[A-Za-z0-9_-]+$/),
  gateway_id: z.string().min(2).max(50).regex(/^[A-Za-z0-9_-]+$/).default("NODE-B-GW-01"),
  category: alertCategorySchema.default("GENERAL_SOS"),
  title: z.string().min(2).max(140).optional(),
  description: z.string().max(600).default("SOS button pressed on ESP32 Field Transmitter."),
  reported_severity: z.number().int().min(1).max(5).default(4),
  affected_people: z.number().int().min(1).max(500).default(1),
  environmental_conditions: z.string().max(200).default("Field conditions unknown"),
  hazard_notes: z.string().max(300).default(""),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  gps_valid: z.boolean().default(true),
  rssi: z.number().int().min(-150).max(20).optional(),
  snr: z.number().min(-30).max(30).optional(),
  battery_pct: z.number().int().min(0).max(100).optional(),
  checksum_crc16: z.string().max(12).optional(),
  queued_offline: z.boolean().default(false),
});

export const createAlertSchema = z.object({
  event_id: z.string().min(4).max(80).optional(),
  device_id: z.string().min(2).max(50).default("NODE-A-TX-01"),
  source_type: z.enum(["HARDWARE", "SIMULATION", "WEB_COMMAND"]).default("WEB_COMMAND"),
  category: alertCategorySchema,
  title: z.string().min(3).max(160),
  description: z.string().max(600).default(""),
  language: z.enum(["en", "ta"]).default("en"),
  template_id: z.string().max(60).optional(),
  reported_severity: z.number().int().min(1).max(5).default(3),
  affected_people: z.number().int().min(1).max(500).default(1),
  environmental_conditions: z.string().max(240).default("Clear / Unknown"),
  hazard_notes: z.string().max(320).default(""),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  gps_valid: z.boolean().default(true),
});

export const updateAlertSchema = z.object({
  status: alertStatusSchema.optional(),
  ack_status: z.enum(["PENDING", "ACK_SENT", "ACK_CONFIRMED", "FAILED"]).optional(),
  override_priority: prioritySchema.nullable().optional(),
  human_reviewed: z.boolean().optional(),
  reviewed_by: z.string().max(100).optional(),
  review_notes: z.string().max(400).optional(),
  sync_status: z.enum(["QUEUED_LOCAL", "RETRYING", "SYNCED", "FAILED"]).optional(),
});

export const sensorSchema = z.object({
  device_id: z.string().min(2).max(50).regex(/^[A-Za-z0-9_-]+$/),
  source_type: z.enum(["HARDWARE", "SIMULATION"]).default("HARDWARE"),
  battery_pct: z.number().int().min(0).max(100),
  battery_voltage: z.number().min(0).max(20).optional(),
  water_level_cm: z.number().min(0).max(2000).optional(),
  temperature_c: z.number().min(-50).max(85).optional(),
  humidity_pct: z.number().min(0).max(100).optional(),
  rssi: z.number().int().min(-150).max(20).optional(),
  snr: z.number().min(-30).max(30).optional(),
  gps_satellites: z.number().int().min(0).max(40).optional(),
});

export const simulationSosSchema = z.object({
  device_id: z.enum(["VNODE-C-SIM", "VNODE-D-SIM"]).default("VNODE-C-SIM"),
  category: alertCategorySchema.optional(),
  title: z.string().min(3).max(140).optional(),
  affected_people: z.number().int().min(1).max(200).optional(),
  reported_severity: z.number().int().min(1).max(5).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  queued_offline: z.boolean().default(false),
});

export const simulationScenarioSchema = z.object({
  action: z
    .enum(["START", "PAUSE", "RESET", "TOGGLE_OUTAGE", "FLUSH_SYNC", "UPDATE", "SWITCH_HAZARD"])
    .default("START"),
  name: z.string().min(3).max(120).optional(),
  hazard_type: z.enum(["FLOOD", "CYCLONE", "EARTHQUAKE", "LANDSLIDE"]).optional(),
  severity_level: z.number().int().min(1).max(5).optional(),
  radius_meters: z.number().int().min(300).max(15000).optional(),
  network_outage_active: z.boolean().optional(),
});

export const createTeamSchema = z.object({
  name: z.string().min(2).max(100),
  specialty: z.enum(["FLOOD_WATER", "MEDICAL_EMS", "SEARCH_RESCUE", "FIRE_HAZMAT", "LOGISTICS"]),
  members_count: z.number().int().min(1).max(50).default(4),
  contact_channel: z.string().min(2).max(40).default("VHF-CH-4"),
  resources: z.array(z.string().min(1).max(50)).default([]),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const createAssignmentSchema = z.object({
  alert_id: z.string().min(1),
  team_id: z.string().min(1),
  notes: z.string().max(400).default(""),
});

export const updateAssignmentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["ASSIGNED", "ACKNOWLEDGED", "EN_ROUTE", "ON_SCENE", "COMPLETED", "CANCELLED"]),
  notes: z.string().max(400).optional(),
});

// Simple per-instance sliding window rate limiter (serverless best-effort)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

function safeCompareSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the ESP32 Gateway authentication token using timing-safe comparison.
 * When `RESQ_GATEWAY_TOKEN` is configured, requires a matching token.
 * An interactive browser Hardware Test Lab bypass is only permitted when
 * `ALLOW_DEMO_LAB_BYPASS=true` is explicitly set (never enabled implicitly in production).
 */
export function verifyGatewayAuth(request: Request): { ok: boolean; mode: "token" | "demo-lab" | "denied" } {
  const configuredToken = process.env.RESQ_GATEWAY_TOKEN?.trim();
  const providedToken =
    request.headers.get("x-gateway-token")?.trim() ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (configuredToken && configuredToken !== "change-me-to-a-strong-random-gateway-token") {
    if (providedToken && safeCompareSecret(providedToken, configuredToken)) {
      return { ok: true, mode: "token" };
    }
    if (
      process.env.ALLOW_DEMO_LAB_BYPASS === "true" &&
      request.headers.get("x-demo-test-lab") === "true"
    ) {
      return { ok: true, mode: "demo-lab" };
    }
    return { ok: false, mode: "denied" };
  }

  // No server token configured yet (initial zero-config preview / local dev)
  if (process.env.STRICT_API_AUTH === "true") {
    return { ok: false, mode: "denied" };
  }
  return { ok: true, mode: "demo-lab" };
}

export { safeCompareSecret };

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}
