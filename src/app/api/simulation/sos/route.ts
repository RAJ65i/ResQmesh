import { NextResponse } from "next/server";
import { getScenarioState, ingestAlert } from "@/lib/store";
import { checkRateLimit, getClientIp, jsonError, simulationSosSchema } from "@/lib/validation";
import type { AlertCategory } from "@/types/resq";

const SIM_TEMPLATES_BY_HAZARD: Record<
  string,
  Array<{
    category: AlertCategory;
    title: string;
    description: string;
    conditions: string;
    hazards: string;
    severity: number;
    people: number;
  }>
> = {
  FLOOD: [
    {
      category: "FLOOD_RESCUE",
      title: "[SIMULATED] Rising Water Around Apartment Block",
      description: "Virtual SOS emitted by ResQVision flood digital twin. Not a real hardware transmission.",
      conditions: "Heavy storm, rising water, low visibility night",
      hazards: "Ground floor submerged, elderly resident reported",
      severity: 5,
      people: 5,
    },
    {
      category: "MEDICAL",
      title: "[SIMULATED] Oxygen Dependency in Flooded Shelter",
      description: "Simulated medical distress beacon via virtual node.",
      conditions: "Power outage, flooded access road",
      hazards: "Medical oxygen dependency reported",
      severity: 4,
      people: 1,
    },
    {
      category: "TRAPPED",
      title: "[SIMULATED] Commuters Stranded on Overpass",
      description: "Simulated stranded group beacon awaiting boat dispatch.",
      conditions: "Strong current, rain",
      hazards: "Children present among stranded group",
      severity: 4,
      people: 7,
    },
  ],
  CYCLONE: [
    {
      category: "TRAPPED",
      title: "[SIMULATED] Roof Sheeting Blown Off — Family Trapped",
      description: "Virtual cyclone SOS from coastal corridor digital twin. Not a physical LoRa transmission.",
      conditions: "Cyclone wind gusts 120 km/h, storm surge, power outage",
      hazards: "Electric wire down near doorway, child present",
      severity: 5,
      people: 6,
    },
    {
      category: "MEDICAL",
      title: "[SIMULATED] Head Injury from Fallen Tree Branch",
      description: "Simulated cyclone casualty alert awaiting EMS clearance.",
      conditions: "Heavy rain, blocked roads, storm",
      hazards: "Severe bleeding reported, debris obstruction",
      severity: 4,
      people: 2,
    },
  ],
  LANDSLIDE: [
    {
      category: "STRUCTURAL_COLLAPSE",
      title: "[SIMULATED] Mudslide Buried Lower Access Road & Shed",
      description: "Virtual landslide SOS from ridge zone digital twin. Not a real RF alert.",
      conditions: "Continuous rain, unstable slope, low visibility night",
      hazards: "Collapse risk, trapped individuals, possible landslide aftershock",
      severity: 5,
      people: 5,
    },
    {
      category: "MEDICAL",
      title: "[SIMULATED] Hikers Stranded Behind Boulder Blockage",
      description: "Simulated ridge evacuation request via virtual node.",
      conditions: "Fog, slippery slope, rain",
      hazards: "Elderly hiker injured, trapped on ridge",
      severity: 4,
      people: 3,
    },
  ],
};

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(`sim-sos:${ip}`, 40, 60_000)) {
      return jsonError("Simulation rate limit exceeded.", 429);
    }

    const body = await request.json().catch(() => ({}));
    const parsed = simulationSosSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Simulation SOS payload invalid.", 400, parsed.error.flatten());
    }

    const { scenario, timeline } = getScenarioState();
    const pool = SIM_TEMPLATES_BY_HAZARD[scenario.hazard_type] ?? SIM_TEMPLATES_BY_HAZARD.FLOOD;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const jitterLat = (Math.random() - 0.5) * 0.018;
    const jitterLng = (Math.random() - 0.5) * 0.018;

    const eventId = `EVT-SIM-${Date.now().toString().slice(-6)}`;
    const isOffline = parsed.data.queued_offline || scenario.network_outage_active;

    const { alert } = await ingestAlert({
      event_id: eventId,
      device_id: parsed.data.device_id,
      gateway_id: "NODE-B-GW-01",
      source_type: "SIMULATION",
      category: parsed.data.category ?? tpl.category,
      title: parsed.data.title ?? tpl.title,
      description: tpl.description,
      reported_severity: parsed.data.reported_severity ?? tpl.severity,
      affected_people: parsed.data.affected_people ?? tpl.people,
      environmental_conditions: tpl.conditions,
      hazard_notes: tpl.hazards,
      latitude: parsed.data.latitude ?? Number((scenario.center_lat + jitterLat).toFixed(5)),
      longitude: parsed.data.longitude ?? Number((scenario.center_lng + jitterLng).toFixed(5)),
      gps_valid: true,
      rssi: Math.floor(-84 - Math.random() * 28),
      snr: Number((-2 + Math.random() * 10).toFixed(1)),
      queued_offline: isOffline,
      scenario_id: scenario.id,
    });

    timeline.unshift({
      id: `tl-${crypto.randomUUID().slice(0, 6)}`,
      scenario_id: scenario.id,
      event_type: "VIRTUAL_SOS",
      label: isOffline
        ? `Virtual SOS Queued Offline (${eventId})`
        : `Virtual SOS Generated (${eventId})`,
      details: `${parsed.data.device_id} emitted simulated ${alert.category} alert (${alert.ai_priority}).`,
      is_simulated: true,
      created_at: new Date().toISOString(),
    });

    return NextResponse.json(
      { ok: true, simulated: true, queued_offline: isOffline, alert },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/simulation/sos]", err);
    return jsonError("Failed to generate simulated SOS.", 500);
  }
}
