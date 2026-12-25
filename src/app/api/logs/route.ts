import { NextResponse } from "next/server";
import { listLogs } from "@/lib/store";
import { jsonError } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = Number(url.searchParams.get("limit") ?? 100);
    const limit = Number.isFinite(limitParam) ? Math.min(200, Math.max(10, limitParam)) : 100;
    const logs = await listLogs(limit);
    return NextResponse.json({ ok: true, count: logs.length, logs });
  } catch (err) {
    console.error("[GET /api/logs]", err);
    return jsonError("Failed to retrieve communication logs.", 500);
  }
}
