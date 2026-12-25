import { NextResponse } from "next/server";
import { getScenarioState, mutateScenario } from "@/lib/store";
import { jsonError, simulationScenarioSchema } from "@/lib/validation";

export async function GET() {
  try {
    const state = getScenarioState();
    return NextResponse.json({ ok: true, ...state });
  } catch (err) {
    console.error("[GET /api/simulation/scenario]", err);
    return jsonError("Failed to fetch simulation scenario.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonError("Invalid JSON body.", 400);

    const parsed = simulationScenarioSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Scenario action validation failed.", 400, parsed.error.flatten());
    }

    const result = mutateScenario(parsed.data);
    return NextResponse.json({ ok: true, simulated: true, ...result });
  } catch (err) {
    console.error("[POST /api/simulation/scenario]", err);
    return jsonError("Failed to update disaster scenario.", 500);
  }
}
