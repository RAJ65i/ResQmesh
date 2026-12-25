"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, SourceBadge } from "@/components/StatusBadges";
import type {
  AssignmentStatus,
  EmergencyAlert,
  RescueAssignment,
  RescueTeam,
  TeamAvailability,
  TeamSpecialty,
} from "@/types/resq";

const NEXT_STATUS: Record<AssignmentStatus, AssignmentStatus | null> = {
  ASSIGNED: "ACKNOWLEDGED",
  ACKNOWLEDGED: "EN_ROUTE",
  EN_ROUTE: "ON_SCENE",
  ON_SCENE: "COMPLETED",
  COMPLETED: null,
  CANCELLED: null,
};

export default function RescuePage() {
  const [teams, setTeams] = useState<RescueTeam[]>([]);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [assignments, setAssignments] = useState<RescueAssignment[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newTeam, setNewTeam] = useState({
    name: "",
    specialty: "FLOOD_WATER" as TeamSpecialty,
    members_count: 5,
    contact_channel: "VHF-CH-9",
    resources: "Rescue Boat, Life Jackets, Med Kit",
  });

  const [assignForm, setAssignForm] = useState({
    alert_id: "",
    team_id: "",
    notes: "",
  });

  const loadAll = useCallback(async () => {
    const [tRes, aRes, asRes] = await Promise.all([
      fetch("/api/rescue-teams", { cache: "no-store" }),
      fetch("/api/alerts", { cache: "no-store" }),
      fetch("/api/assignments", { cache: "no-store" }),
    ]);
    const [t, a, as] = await Promise.all([tRes.json(), aRes.json(), asRes.json()]);
    if (t.ok) setTeams(t.teams);
    if (a.ok) setAlerts(a.alerts);
    if (as.ok) setAssignments(as.assignments);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const registerTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeam.name.trim()) return;
    const res = await fetch("/api/rescue-teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newTeam.name.trim(),
        specialty: newTeam.specialty,
        members_count: newTeam.members_count,
        contact_channel: newTeam.contact_channel,
        resources: newTeam.resources.split(",").map((s) => s.trim()).filter(Boolean),
        latitude: 13.0815 + Math.random() * 0.01,
        longitude: 80.2645 + Math.random() * 0.01,
      }),
    });
    if (res.ok) {
      setNewTeam((prev) => ({ ...prev, name: "" }));
      setFeedback("New rescue team registered and visible on the Live Map.");
      await loadAll();
    }
  };

  const assignTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.alert_id || !assignForm.team_id) return;
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assignForm),
    });
    const json = await res.json();
    if (json.ok) {
      setAssignForm({ alert_id: "", team_id: "", notes: "" });
      setFeedback(`Assigned ${json.assignment.team_name} to ${json.assignment.event_id}.`);
      await loadAll();
    }
  };

  const advanceAssignment = async (id: string, status: AssignmentStatus) => {
    const res = await fetch("/api/assignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await loadAll();
  };

  const toggleAvailability = async (id: string, availability: TeamAvailability) => {
    await fetch("/api/rescue-teams", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, availability }),
    });
    await loadAll();
  };

  const openAlerts = alerts.filter((a) => a.status !== "RESOLVED" && a.status !== "CANCELLED");

  return (
    <AppShell
      title="ResQCoord — Rescue Team Coordination"
      subtitle="Register squads, dispatch units to human-reviewed SOS alerts, and track mission progress"
      actions={
        <button type="button" onClick={loadAll} className="btn-ghost py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      }
    >
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Teams Directory */}
        <section className="glass-card p-5 lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-signal-cyan" />
            Rescue Units ({teams.length})
          </h2>
          <div className="space-y-3">
            {teams.map((t) => (
              <div key={t.id} className="rounded-xl border border-white/10 bg-navy-950/80 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{t.name}</h3>
                    <p className="text-xs text-slate-400">
                      {t.specialty.replaceAll("_", " ")} · {t.members_count} members · Radio{" "}
                      <span className="font-mono text-signal-cyan">{t.contact_channel}</span>
                    </p>
                  </div>
                  <select
                    className="rounded-lg border border-white/15 bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white"
                    value={t.availability}
                    onChange={(e) => toggleAvailability(t.id, e.target.value as TeamAvailability)}
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="DEPLOYED">DEPLOYED</option>
                    <option value="OFF_DUTY">OFF_DUTY</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.resources.map((r) => (
                    <span
                      key={r}
                      className="rounded-md border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-200"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Assign + Register Forms */}
        <div className="space-y-6 lg:col-span-5">
          <form onSubmit={assignTeam} className="glass-card p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Assign Team to Alert</h2>
            <select
              required
              className="input-field"
              value={assignForm.alert_id}
              onChange={(e) => setAssignForm({ ...assignForm, alert_id: e.target.value })}
            >
              <option value="">Select active emergency alert...</option>
              {openAlerts.map((a) => (
                <option key={a.id} value={a.id}>
                  [{a.source_type}] {a.event_id} — {a.title.slice(0, 40)}
                </option>
              ))}
            </select>
            <select
              required
              className="input-field"
              value={assignForm.team_id}
              onChange={(e) => setAssignForm({ ...assignForm, team_id: e.target.value })}
            >
              <option value="">Select rescue team...</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.availability})
                </option>
              ))}
            </select>
            <input
              className="input-field"
              placeholder="Dispatch instructions (route, gear, radio check)..."
              value={assignForm.notes}
              onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })}
            />
            <button type="submit" className="btn-primary w-full text-xs">
              Confirm Human Dispatch Assignment
            </button>
          </form>

          <form onSubmit={registerTeam} className="glass-card p-5 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-400" />
              Register New Rescue Team
            </h2>
            <input
              required
              className="input-field"
              placeholder="Team name (e.g., Delta Boat Squad)"
              value={newTeam.name}
              onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                className="input-field"
                value={newTeam.specialty}
                onChange={(e) => setNewTeam({ ...newTeam, specialty: e.target.value as TeamSpecialty })}
              >
                <option value="FLOOD_WATER">Flood / Water</option>
                <option value="MEDICAL_EMS">Medical / EMS</option>
                <option value="SEARCH_RESCUE">Search & Rescue</option>
                <option value="FIRE_HAZMAT">Fire / HazMat</option>
                <option value="LOGISTICS">Logistics</option>
              </select>
              <input
                type="number"
                min={1}
                className="input-field"
                value={newTeam.members_count}
                onChange={(e) => setNewTeam({ ...newTeam, members_count: Number(e.target.value) })}
              />
            </div>
            <input
              className="input-field"
              placeholder="Resources (comma separated)"
              value={newTeam.resources}
              onChange={(e) => setNewTeam({ ...newTeam, resources: e.target.value })}
            />
            <button type="submit" className="btn-ghost w-full text-xs">
              Add Rescue Team
            </button>
          </form>
        </div>
      </div>

      {/* Active Missions Table */}
      <section className="glass-card mt-6 p-5">
        <h2 className="mb-3 text-base font-bold text-white">Active Mission Progress</h2>
        <div className="space-y-3">
          {assignments.map((as) => {
            const alert = alerts.find((a) => a.id === as.alert_id);
            const next = NEXT_STATUS[as.status];
            return (
              <div
                key={as.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-950/80 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-signal-cyan">{as.event_id}</span>
                    {alert && <SourceBadge source={alert.source_type} />}
                    {alert && <PriorityBadge priority={alert.override_priority ?? alert.ai_priority} />}
                    <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                      {as.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {as.team_name} — {alert?.title ?? as.event_id}
                  </p>
                  {as.notes && <p className="text-xs text-slate-400">{as.notes}</p>}
                </div>
                {next && (
                  <button
                    type="button"
                    onClick={() => advanceAssignment(as.id, next)}
                    className="btn-primary py-1.5 text-xs"
                  >
                    Mark {next.replace("_", " ")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
