"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Brain,
  CheckCircle2,
  Crosshair,
  Languages,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  AckBadge,
  AlertStatusBadge,
  PriorityBadge,
  SourceBadge,
  SyncBadge,
} from "@/components/StatusBadges";
import { computeExplainablePriority } from "@/lib/ai-priority";
import { SOS_TEMPLATES } from "@/lib/sos-templates";
import { formatCoords, formatRelativeTime } from "@/lib/utils";
import type {
  AlertCategory,
  AlertStatus,
  EmergencyAlert,
  LanguageCode,
  PriorityLevel,
} from "@/types/resq";

const CATEGORIES: AlertCategory[] = [
  "FLOOD_RESCUE",
  "MEDICAL",
  "TRAPPED",
  "FIRE",
  "STRUCTURAL_COLLAPSE",
  "SUPPLIES",
  "GENERAL_SOS",
];

export default function SosPage() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lang, setLang] = useState<LanguageCode>("en");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  const [form, setForm] = useState({
    title: "",
    category: "FLOOD_RESCUE" as AlertCategory,
    description: "",
    reported_severity: 4,
    affected_people: 3,
    environmental_conditions: "Heavy rain, rising water",
    hazard_notes: "",
    latitude: 13.0835,
    longitude: 80.2688,
    source_type: "WEB_COMMAND" as "WEB_COMMAND" | "HARDWARE" | "SIMULATION",
  });

  const applyTemplate = (templateId: string, nextLang: LanguageCode = lang) => {
    setSelectedTemplateId(templateId);
    const tpl = SOS_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setForm((prev) => ({
      ...prev,
      category: tpl.category,
      title: tpl.title[nextLang],
      description: tpl.description[nextLang],
      reported_severity: tpl.defaultSeverity,
      affected_people: tpl.defaultPeople,
      environmental_conditions: tpl.environmentalConditions[nextLang],
      hazard_notes: tpl.hazardNotes[nextLang],
    }));
    setFeedback(
      nextLang === "ta"
        ? `தமிழ் அவசர மாதிரி நிரப்பப்பட்டது: ${tpl.label.ta}`
        : `Template loaded: ${tpl.label.en}`
    );
  };

  const switchLanguage = (nextLang: LanguageCode) => {
    setLang(nextLang);
    if (selectedTemplateId) {
      applyTemplate(selectedTemplateId, nextLang);
    }
  };

  const aiPreview = useMemo(
    () =>
      computeExplainablePriority({
        category: form.category,
        reportedSeverity: form.reported_severity,
        affectedPeople: form.affected_people,
        environmentalConditions: form.environmental_conditions,
        hazardNotes: form.hazard_notes,
        description: form.description,
      }),
    [form]
  );

  const loadAlerts = useCallback(async () => {
    try {
      const qs = sourceFilter !== "ALL" ? `?source=${sourceFilter}` : "";
      const res = await fetch(`/api/alerts${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (data.ok) setAlerts(data.alerts);
    } finally {
      setLoading(false);
    }
  }, [sourceFilter]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setFeedback("Geolocation is unavailable in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        }));
        setFeedback("GPS coordinates captured from browser location.");
      },
      () => setFeedback("Could not read browser GPS — enter coordinates manually.")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          language: lang,
          template_id: selectedTemplateId || undefined,
          title: form.title.trim() || `${form.category.replaceAll("_", " ")} Emergency Alert`,
          device_id:
            form.source_type === "HARDWARE"
              ? "NODE-A-TX-01"
              : form.source_type === "SIMULATION"
                ? "VNODE-C-SIM"
                : "COMMAND-WEB",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error ?? "Failed to submit SOS alert.");
      } else {
        setFeedback(`Alert ${json.alert.event_id} created (${json.alert.ai_priority}).`);
        setForm((prev) => ({ ...prev, title: "", description: "", hazard_notes: "" }));
        await loadAlerts();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: string, status: AlertStatus) => {
    const res = await fetch(`/api/alerts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        ack_status: status === "ACKNOWLEDGED" ? "ACK_CONFIRMED" : undefined,
      }),
    });
    if (res.ok) {
      await loadAlerts();
    }
  };

  const submitHumanReview = async (
    id: string,
    overridePriority: PriorityLevel | null,
    note: string
  ) => {
    const res = await fetch(`/api/alerts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        human_reviewed: true,
        override_priority: overridePriority,
        review_notes: note,
      }),
    });
    if (res.ok) {
      setFeedback(
        overridePriority
          ? `Human review saved — priority overridden to ${overridePriority}.`
          : "Human review confirmed AI suggested priority."
      );
      await loadAlerts();
    }
  };

  return (
    <AppShell
      title="Emergency SOS & Alert Console"
      subtitle="Create emergency alerts, inspect explainable AI priority scores, and verify ACK/sync status"
      actions={
        <button type="button" onClick={loadAlerts} className="btn-ghost py-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Alerts
        </button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create SOS Form */}
        <form onSubmit={handleSubmit} className="glass-card-red p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-signal-red" />
              {lang === "ta" ? "அவசர SOS அனுப்பவும்" : "Trigger Emergency SOS"}
            </h2>
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-navy-950 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => switchLanguage("en")}
                className={`rounded-md px-2 py-0.5 transition ${
                  lang === "en" ? "bg-signal-cyan text-navy-950" : "text-slate-300"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLanguage("ta")}
                className={`rounded-md px-2 py-0.5 transition ${
                  lang === "ta" ? "bg-signal-cyan text-navy-950" : "text-slate-300"
                }`}
              >
                தமிழ்
              </button>
            </div>
          </div>

          {/* Bilingual SOS Quick Templates */}
          <div className="rounded-xl border border-cyan-400/20 bg-navy-950/75 p-3 space-y-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-signal-cyan">
              <Languages className="h-3.5 w-3.5" />
              {lang === "ta" ? "விரைவு அவசர மாதிரிகள் (தமிழ் / EN)" : "Quick SOS Templates (English / தமிழ்)"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SOS_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                    selectedTemplateId === tpl.id
                      ? "border-signal-cyan bg-signal-cyan/20 text-signal-cyan"
                      : "border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40"
                  }`}
                >
                  {tpl.label[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Source Label</label>
              <select
                className="input-field"
                value={form.source_type}
                onChange={(e) =>
                  setForm({ ...form, source_type: e.target.value as typeof form.source_type })
                }
              >
                <option value="WEB_COMMAND">Web Command Operator</option>
                <option value="SIMULATION">Simulated Drill Alert</option>
                <option value="HARDWARE">Hardware Node Test</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as AlertCategory })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Alert Headline</label>
            <input
              className="input-field"
              placeholder="e.g., Family trapped on ground floor due to rising floodwater"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Severity (1–5): <strong className="text-white">{form.reported_severity}</strong>
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={form.reported_severity}
                onChange={(e) => setForm({ ...form, reported_severity: Number(e.target.value) })}
                className="w-full accent-signal-red"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Affected People</label>
              <input
                type="number"
                min={1}
                max={500}
                className="input-field"
                value={form.affected_people}
                onChange={(e) => setForm({ ...form, affected_people: Math.max(1, Number(e.target.value)) })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Environmental Conditions</label>
              <input
                className="input-field"
                value={form.environmental_conditions}
                onChange={(e) => setForm({ ...form, environmental_conditions: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Hazard Notes</label>
              <input
                className="input-field"
                placeholder="elderly, oxygen, electric pole..."
                value={form.hazard_notes}
                onChange={(e) => setForm({ ...form, hazard_notes: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Latitude</label>
              <input
                type="number"
                step="0.0001"
                className="input-field font-mono"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Longitude</label>
              <input
                type="number"
                step="0.0001"
                className="input-field font-mono"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
              />
            </div>
          </div>

          <button type="button" onClick={handleLocateMe} className="btn-ghost w-full text-xs">
            <Crosshair className="h-3.5 w-3.5 text-signal-cyan" />
            Use My Browser GPS Coordinates
          </button>

          {/* ResQIntelligence Live Preview */}
          <div className="rounded-xl border border-amber-400/30 bg-navy-950/90 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Brain className="h-4 w-4" />
                ResQIntelligence Preview
              </span>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={aiPreview.priority} />
                <span className="font-mono text-xs text-white">{aiPreview.score}/100</span>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {aiPreview.explanation}
            </p>
            <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
              {aiPreview.factors.map((f) => (
                <div
                  key={f.label}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-navy-900/70 px-2.5 py-1 text-[10px]"
                >
                  <span className="text-slate-300 truncate pr-2">{f.label}</span>
                  <span className="font-mono font-bold text-amber-300">+{f.points}</span>
                </div>
              ))}
            </div>
          </div>

          {feedback && (
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {feedback}
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-danger w-full py-3">
            <ShieldAlert className="h-4 w-4" />
            {submitting ? "Transmitting Alert..." : "Dispatch Emergency Alert"}
          </button>
        </form>

        {/* Alert Feed */}
        <section className="glass-card p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Active & Historical Alerts ({alerts.length})
              </h2>
              <p className="text-xs text-slate-400">
                Verify source badge, CRC-16 validation, ACK, and sync status
              </p>
            </div>
            <div className="flex gap-1.5">
              {["ALL", "HARDWARE", "SIMULATION", "WEB_COMMAND"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSourceFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    sourceFilter === f
                      ? "bg-signal-cyan text-navy-950"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {f.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-xl border border-white/10 bg-navy-950/80 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-signal-cyan">
                      {alert.event_id}
                    </span>
                    <SourceBadge source={alert.source_type} />
                    <PriorityBadge priority={alert.override_priority ?? alert.ai_priority} />
                    <AlertStatusBadge status={alert.status} />
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(alert.created_at)}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">{alert.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{alert.description}</p>
                </div>

                <div className="rounded-lg border border-amber-400/20 bg-amber-500/5 px-3 py-2.5 text-[11px] text-amber-100/90 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-amber-300 font-semibold">
                      AI Suggested: {alert.ai_priority} ({alert.ai_score}/100)
                    </span>
                    {alert.human_reviewed ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <UserCheck className="h-3 w-3" />
                        HUMAN REVIEWED{alert.override_priority ? ` → ${alert.override_priority}` : " (CONFIRMED)"}
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        AWAITING HUMAN REVIEW
                      </span>
                    )}
                  </div>
                  <p>{alert.ai_explanation}</p>
                  {alert.ai_factors && alert.ai_factors.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {alert.ai_factors.map((f) => (
                        <span
                          key={f.label}
                          className="rounded border border-white/10 bg-navy-950/70 px-1.5 py-0.5 text-[10px] font-mono text-slate-300"
                        >
                          {f.label}: +{f.points}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
                    <span className="text-[10px] text-slate-400 mr-1">Commander Review:</span>
                    <button
                      type="button"
                      onClick={() =>
                        submitHumanReview(alert.id, null, "Commander confirmed AI suggested priority.")
                      }
                      className="rounded border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/20"
                    >
                      Confirm AI
                    </button>
                    {(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          submitHumanReview(
                            alert.id,
                            lvl,
                            `Commander manually overridden from ${alert.ai_priority} to ${lvl}.`
                          )
                        }
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition ${
                          alert.override_priority === lvl
                            ? "border-signal-cyan bg-signal-cyan/25 text-signal-cyan"
                            : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        Set {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>GPS: {formatCoords(alert.latitude, alert.longitude)}</span>
                    <span>CRC: <code className="text-emerald-300">{alert.checksum_crc16 ?? "OK"}</code></span>
                    <span>ACK: <AckBadge status={alert.ack_status} /></span>
                    <SyncBadge status={alert.sync_status} />
                  </div>
                  <div className="flex gap-1.5">
                    {alert.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(alert.id, "ACKNOWLEDGED")}
                        className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                      >
                        Acknowledge
                      </button>
                    )}
                    {alert.status !== "RESOLVED" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(alert.id, "RESOLVED")}
                        className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
