import { cn } from "@/lib/utils";
import type {
  AckStatus,
  AlertStatus,
  PriorityLevel,
  SourceType,
  SyncStatus,
} from "@/types/resq";

export function SourceBadge({ source }: { source: SourceType }) {
  const styles =
    source === "HARDWARE"
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
      : source === "SIMULATION"
        ? "border-purple-400/40 bg-purple-500/15 text-purple-300"
        : "border-cyan-400/40 bg-cyan-500/15 text-cyan-300";

  const label =
    source === "HARDWARE"
      ? "HARDWARE NODE"
      : source === "SIMULATION"
        ? "SIMULATED"
        : "WEB COMMAND";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
        styles
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          source === "HARDWARE"
            ? "bg-emerald-400"
            : source === "SIMULATION"
              ? "bg-purple-400"
              : "bg-cyan-400"
        )}
      />
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, string> = {
    CRITICAL: "border-signal-red/50 bg-signal-red/20 text-red-200",
    HIGH: "border-amber-400/50 bg-amber-500/20 text-amber-200",
    MEDIUM: "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
    LOW: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
        styles[priority]
      )}
    >
      {priority}
    </span>
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const styles: Record<AlertStatus, string> = {
    ACTIVE: "border-signal-red/40 bg-signal-red/15 text-red-300",
    ACKNOWLEDGED: "border-amber-400/40 bg-amber-500/15 text-amber-300",
    ASSIGNED: "border-cyan-400/40 bg-cyan-500/15 text-cyan-300",
    RESOLVED: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
    CANCELLED: "border-slate-500/40 bg-slate-500/15 text-slate-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase",
        styles[status]
      )}
    >
      {status}
    </span>
  );
}

export function SyncBadge({ status }: { status: SyncStatus }) {
  const styles: Record<SyncStatus, string> = {
    SYNCED: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
    QUEUED_LOCAL: "border-amber-400/45 bg-amber-500/15 text-amber-300",
    RETRYING: "border-cyan-400/40 bg-cyan-500/15 text-cyan-300",
    FAILED: "border-signal-red/45 bg-signal-red/15 text-red-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-mono font-semibold uppercase",
        styles[status]
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}

export function AckBadge({ status }: { status: AckStatus | "NOT_REQUIRED" }) {
  const styles: Record<string, string> = {
    ACK_CONFIRMED: "text-emerald-300",
    ACK_SENT: "text-cyan-300",
    PENDING: "text-amber-300",
    FAILED: "text-red-300",
    NOT_REQUIRED: "text-slate-400",
  };
  return (
    <span className={cn("text-[11px] font-mono font-semibold", styles[status] ?? "text-slate-300")}>
      {status.replace("_", " ")}
    </span>
  );
}
