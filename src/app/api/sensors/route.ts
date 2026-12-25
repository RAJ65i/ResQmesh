import { NextResponse } from "next/server";
import { listSensorReadings, recordSensorReading } from "@/lib/store";
import {
  checkRateLimit,
  getClientIp,
  jsonError,
  sensorSchema,
  verifyGatewayAuth,
} from "@/lib/validation";

export async function GET() {
  try {
    const readings = await listSensorReadings(30);
    return NextResponse.json({ ok: true, count: readings.length, readings });
  } catch (err) {
    console.error("[GET /api/sensors]", err);
    return jsonError("Failed to load sensor readings.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`sensors:${ip}`, 120, 60_000)) {
      return jsonError("Rate limit exceeded.", 429);
    }

    const auth = verifyGatewayAuth(request);
    if (!auth.ok) {
      return jsonError("Unauthorized gateway token.", 401);
    }

    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid JSON body.", 400);

    const parsed = sensorSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Sensor payload validation failed.", 400, parsed.error.flatten());
    }

    const reading = await recordSensorReading(parsed.data);
    return NextResponse.json({ ok: true, reading }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/sensors]", err);
    return jsonError("Failed to record sensor reading.", 500);
  }
}
