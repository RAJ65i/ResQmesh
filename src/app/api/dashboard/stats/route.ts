import { NextResponse } from "next/server";
import { getDashboardStats } from "@/lib/store";
import { jsonError } from "@/lib/validation";

export async function GET() {
  try {
    const stats = await getDashboardStats();
    return NextResponse.json({ ok: true, stats });
  } catch (err) {
    console.error("[GET /api/dashboard/stats]", err);
    return jsonError("Failed to retrieve dashboard stats.", 500);
  }
}
