import { NextResponse } from "next/server";
import { requireOperatorAuth } from "@/lib/auth";
import { ingestAlert, listAlerts } from "@/lib/store";
import { checkRateLimit, createAlertSchema, getClientIp, jsonError } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const source = url.searchParams.get("source");
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");

    const alerts = await listAlerts({ source, status, priority });
    return NextResponse.json({ ok: true, count: alerts.length, alerts });
  } catch (err) {
    console.error("[GET /api/alerts]", err);
    return jsonError("Failed to fetch emergency alerts.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`alerts-create:${ip}`, 40, 60_000)) {
      return jsonError("Too many alert submissions. Please wait.", 429);
    }

    const auth = await requireOperatorAuth(request, ["admin", "commander", "rescuer"]);
    if (!auth.ok) {
      return jsonError(auth.reason ?? "Unauthorized.", 401);
    }

    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid JSON body.", 400);

    const parsed = createAlertSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Alert validation failed.", 400, parsed.error.flatten());
    }

    const d = parsed.data;
    const eventId =
      d.event_id ??
      `EVT-${d.source_type === "SIMULATION" ? "SIM" : d.source_type === "HARDWARE" ? "HW" : "CMD"}-${Date.now().toString().slice(-6)}`;

    const { alert, duplicate } = await ingestAlert({
      event_id: eventId,
      device_id: d.device_id,
      gateway_id: d.source_type === "WEB_COMMAND" ? "COMMAND-WEB" : "NODE-B-GW-01",
      source_type: d.source_type,
      category: d.category,
      title: d.title,
      description: d.description,
      language: d.language,
      template_id: d.template_id,
      reported_severity: d.reported_severity,
      affected_people: d.affected_people,
      environmental_conditions: d.environmental_conditions,
      hazard_notes: d.hazard_notes,
      latitude: d.latitude,
      longitude: d.longitude,
      gps_valid: d.gps_valid,
    });

    return NextResponse.json(
      { ok: true, duplicate, alert },
      { status: duplicate ? 200 : 201 }
    );
  } catch (err) {
    console.error("[POST /api/alerts]", err);
    return jsonError("Failed to create emergency alert.", 500);
  }
}
