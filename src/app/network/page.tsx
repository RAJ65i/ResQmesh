"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NetworkTopology } from "@/components/NetworkTopology";
import type { Device } from "@/types/resq";

export default function NetworkPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDevices = useCallback(async () => {
    try {
      const res = await fetch("/api/devices", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) setDevices(json.devices);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
    const timer = setInterval(loadDevices, 8000);
    return () => clearInterval(timer);
  }, [loadDevices]);

  return (
    <AppShell
      title="Decentralized Live Node Network"
      subtitle="Physical 2-node single-hop LoRa link vs. simulated multi-hop decentralized relay topology"
      actions={
        <button type="button" onClick={loadDevices} className="btn-ghost py-1.5 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Sync Nodes
        </button>
      }
    >
      <NetworkTopology devices={devices} />
    </AppShell>
  );
}
