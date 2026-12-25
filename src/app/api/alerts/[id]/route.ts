import { NextResponse } from "next/server";
import { requireOperatorAuth } from "@/lib/auth";
import { listAlerts, updateAlertById } from "@/lib/store";
import { jsonError, updateAlertSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const alerts = await listAlerts();
    const alert = alerts.find((a) => a.id === id || a.event_id === id);
    if (!alert) return jsonError("Alert not found.", 404);
    return NextResponse.json({ ok: true, alert });
  } catch (err) {
    console.error("[GET /api/alerts/[id]]", err);
    return jsonError("Failed to fetch alert.", 500);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireOperatorAuth(request, ["admin", "commander", "rescuer"]);
    if (!auth.ok) {
      return jsonError(auth.reason ?? "Unauthorized.", 401);
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid JSON body.", 400);

    const parsed = updateAlertSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Update validation failed.", 400, parsed.error.flatten());
    }

    // Only admin/commander may override AI priority suggestions
    if (
      parsed.data.override_priority !== undefined &&
      auth.role !== "admin" &&
      auth.role !== "commander"
    ) {
      return jsonError("Only commanders or admins can override priority scores.", 403);
    }

    const updated = await updateAlertById(id, {
      ...parsed.data,
      reviewed_by:
        parsed.data.reviewed_by ??
        (parsed.data.human_reviewed || parsed.data.override_priority !== undefined
          ? auth.email ?? "Commander"
          : undefined),
    });
    if (!updated) return jsonError("Emergency alert not found.", 404);
    return NextResponse.json({ ok: true, alert: updated });
  } catch (err) {
    console.error("[PATCH /api/alerts/[id]]", err);
    return jsonError("Failed to update emergency alert.", 500);
  }
}
