import { NextResponse } from "next/server";
import { requireOperatorAuth } from "@/lib/auth";
import { createAssignment, listAssignments, updateAssignmentStatus } from "@/lib/store";
import { createAssignmentSchema, jsonError, updateAssignmentSchema } from "@/lib/validation";

export async function GET() {
  try {
    const assignments = await listAssignments();
    return NextResponse.json({ ok: true, assignments });
  } catch (err) {
    console.error("[GET /api/assignments]", err);
    return jsonError("Failed to load rescue assignments.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireOperatorAuth(request, ["admin", "commander"]);
    if (!auth.ok) return jsonError(auth.reason ?? "Unauthorized.", 401);

    const body = await request.json().catch(() => null);
    const parsed = createAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid assignment payload.", 400, parsed.error.flatten());
    }

    const assignment = await createAssignment(parsed.data);
    if (!assignment) return jsonError("Alert or rescue team not found.", 404);
    return NextResponse.json({ ok: true, assignment }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/assignments]", err);
    return jsonError("Failed to assign rescue team.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireOperatorAuth(request, ["admin", "commander", "rescuer"]);
    if (!auth.ok) return jsonError(auth.reason ?? "Unauthorized.", 401);

    const body = await request.json().catch(() => null);
    const parsed = updateAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid assignment status update.", 400, parsed.error.flatten());
    }

    const updated = await updateAssignmentStatus(
      parsed.data.id,
      parsed.data.status,
      parsed.data.notes
    );
    if (!updated) return jsonError("Assignment not found.", 404);
    return NextResponse.json({ ok: true, assignment: updated });
  } catch (err) {
    console.error("[PATCH /api/assignments]", err);
    return jsonError("Failed to update assignment.", 500);
  }
}
