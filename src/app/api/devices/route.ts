import { NextResponse } from "next/server";
import { listDevices } from "@/lib/store";
import { jsonError } from "@/lib/validation";

export async function GET() {
  try {
    const devices = await listDevices();
    return NextResponse.json({ ok: true, count: devices.length, devices });
  } catch (err) {
    console.error("[GET /api/devices]", err);
    return jsonError("Failed to retrieve devices.", 500);
  }
}
