import { NextResponse } from "next/server";
import { requireOperatorAuth } from "@/lib/auth";
import { createTeam, listTeams, updateTeamAvailability } from "@/lib/store";
import { createTeamSchema, jsonError } from "@/lib/validation";
import { z } from "zod";

const patchTeamSchema = z.object({
  id: z.string().min(1),
  availability: z.enum(["AVAILABLE", "DEPLOYED", "OFF_DUTY"]),
});

export async function GET() {
  try {
    const teams = await listTeams();
    return NextResponse.json({ ok: true, teams });
  } catch (err) {
    console.error("[GET /api/rescue-teams]", err);
    return jsonError("Failed to load rescue teams.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireOperatorAuth(request, ["admin", "commander"]);
    if (!auth.ok) return jsonError(auth.reason ?? "Unauthorized.", 401);

    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid JSON body.", 400);

    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Rescue team validation failed.", 400, parsed.error.flatten());
    }

    const team = await createTeam(parsed.data);
    return NextResponse.json({ ok: true, team }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/rescue-teams]", err);
    return jsonError("Failed to register rescue team.", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireOperatorAuth(request, ["admin", "commander", "rescuer"]);
    if (!auth.ok) return jsonError(auth.reason ?? "Unauthorized.", 401);

    const body = await request.json().catch(() => null);
    const parsed = patchTeamSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid team update.", 400, parsed.error.flatten());
    }

    const team = await updateTeamAvailability(parsed.data.id, parsed.data.availability);
    if (!team) return jsonError("Rescue team not found.", 404);
    return NextResponse.json({ ok: true, team });
  } catch (err) {
    console.error("[PATCH /api/rescue-teams]", err);
    return jsonError("Failed to update rescue team.", 500);
  }
}
