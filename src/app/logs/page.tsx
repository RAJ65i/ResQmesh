"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, UploadCloud } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AckBadge, SourceBadge, SyncBadge } from "@/components/StatusBadges";
import { formatRelativeTime } from "@/lib/utils";
import type { CommLog } from "@/types/resq";

export default function LogsPage() {
  const [logs, setLogs] = useState<CommLog[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/logs", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) setLogs(json.logs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const flushQueue = async () => {
    await fetch("/api/simulation/scenario", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "FLUSH_SYNC" }),
    });
    await loadLogs();
  };

  const visible = filter === "ALL" ? logs : logs.filter((l) => l.source_type === filter);

  return (
    <AppShell
      title="Communication & Sync Logs"
      subtitle="Packet audit trail across LoRa uplinks, ACK downlinks, duplicate filtering & cloud sync"
      actions={
        <>
          <button type="button" onClick={flushQueue} className="btn-primary py-1.5 text-xs">
            <UploadCloud className="h-3.5 w-3.5" />
            Sync Pending Queue
          </button>
          <button type="button" onClick={loadLogs} className="btn-ghost py-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </>
      }
    >
      <div className="mb-4 flex gap-2">
        {["ALL", "HARDWARE", "SIMULATION", "WEB_COMMAND"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filter === f
                ? "bg-signal-cyan text-navy-950"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            {f.replace("_", " ")}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-navy-900/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Event ID</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">TX Status</th>
                <th className="px-4 py-3">ACK</th>
                <th className="px-4 py-3">Sync</th>
                <th className="px-4 py-3">RSSI/SNR</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {visible.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3 font-mono text-signal-cyan whitespace-nowrap">
                    {log.event_id}
                    <span className="ml-1.5 text-[10px] text-slate-500">#{log.seq_num}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <SourceBadge source={log.source_type} />
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-200 whitespace-nowrap">
                    {log.sender_device} → {log.receiver_device}
                    <div className="text-[10px] text-slate-500 font-sans">{log.notes}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        log.tx_status === "DUPLICATE_DROPPED"
                          ? "bg-amber-500/20 text-amber-300"
                          : log.tx_status === "FAILED" || log.tx_status === "CHECKSUM_FAILED"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {log.tx_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <AckBadge status={log.ack_status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <SyncBadge status={log.sync_status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                    {log.rssi !== null ? `${log.rssi} dBm` : "—"}
                    {log.snr !== null ? ` / ${log.snr} dB` : ""}
                  </td>
                  <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                    {formatRelativeTime(log.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
