import { NextResponse } from "next/server";
import { computeCrc16Hex } from "@/lib/ai-priority";
import { ingestAlert, recordChecksumFailure } from "@/lib/store";
import {
  checkRateLimit,
  deviceEventSchema,
  getClientIp,
  jsonError,
  verifyGatewayAuth,
} from "@/lib/validation";

/**
 * POST /api/device/events
 * Receives authenticated emergency packets from ESP32 Node B Gateway
 * (or the browser Hardware Test Lab when enabled for hackathon demos).
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`device-events:${ip}`, 90, 60_000)) {
      return jsonError("Rate limit exceeded. Retry shortly.", 429);
    }

    const auth = verifyGatewayAuth(request);
    if (!auth.ok) {
      return jsonError("Unauthorized gateway token.", 401);
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody) {
      return jsonError("Invalid JSON request body.", 400);
    }

    const parsed = deviceEventSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonError("Payload validation failed.", 400, parsed.error.flatten());
    }

    const d = parsed.data;
    const expectedCrc = computeCrc16Hex(
      `${d.event_id}|${d.device_id}|${d.latitude.toFixed(4)}|${d.longitude.toFixed(4)}|${d.category}`
    );

    // Reject corrupted radio payloads when a checksum is supplied
    if (d.checksum_crc16 && d.checksum_crc16.trim().toUpperCase() !== expectedCrc) {
      await recordChecksumFailure({
        event_id: d.event_id,
        seq_num: d.seq_num,
        device_id: d.device_id,
        gateway_id: d.gateway_id,
        rssi: d.rssi,
        snr: d.snr,
        providedCrc: d.checksum_crc16.trim().toUpperCase(),
        expectedCrc,
      });
      return jsonError("CRC-16 checksum verification failed; packet quarantined.", 422, {
        event_id: d.event_id,
        checksum_valid: false,
      });
    }

    const { alert, duplicate } = await ingestAlert({
      event_id: d.event_id,
      seq_num: d.seq_num,
      device_id: d.device_id,
      gateway_id: d.gateway_id,
      source_type: "HARDWARE",
      category: d.category,
      title: d.title ?? `Hardware SOS — ${d.device_id}`,
      description: d.description,
      reported_severity: d.reported_severity,
      affected_people: d.affected_people,
      environmental_conditions: d.environmental_conditions,
      hazard_notes: d.hazard_notes,
      latitude: d.latitude,
      longitude: d.longitude,
      gps_valid: d.gps_valid,
      rssi: d.rssi,
      snr: d.snr,
      battery_pct: d.battery_pct,
      checksum_crc16: d.checksum_crc16 ?? expectedCrc,
      queued_offline: d.queued_offline,
    });

    if (duplicate) {
      return NextResponse.json(
        {
          ok: true,
          duplicate: true,
          message: "Event already synchronized (idempotent ACK).",
          event_id: alert.event_id,
          alert,
          auth_mode: auth.mode,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        duplicate: false,
        ack: "ACK_CONFIRMED",
        event_id: alert.event_id,
        sync_status: alert.sync_status,
        ai_priority: alert.ai_priority,
        ai_score: alert.ai_score,
        alert,
        auth_mode: auth.mode,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/device/events]", err);
    return jsonError("Internal server error while processing gateway event.", 500);
  }
}
