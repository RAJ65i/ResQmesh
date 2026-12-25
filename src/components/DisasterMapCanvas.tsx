"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type {
  Device,
  DisasterScenario,
  EmergencyAlert,
  RescueTeam,
} from "@/types/resq";

export interface MapLayerToggles {
  alerts: boolean;
  hardwareNodes: boolean;
  virtualNodes: boolean;
  teams: boolean;
  floodZone: boolean;
}

export default function DisasterMapCanvas({
  alerts,
  devices,
  teams,
  scenario,
  layers,
  onMapClick,
}: {
  alerts: EmergencyAlert[];
  devices: Device[];
  teams: RescueTeam[];
  scenario: DisasterScenario | null;
  layers: MapLayerToggles;
  onMapClick?: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.0827, 80.2685],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors | ResQMesh X",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (onMapClick) {
      map.on("click", (e: L.LeafletMouseEvent) => {
        onMapClick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [onMapClick]);

  // Render dynamic layers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Simulated Hazard Zone (Flood / Cyclone / Landslide)
    if (layers.floodZone && scenario) {
      const zoneColor =
        scenario.hazard_type === "CYCLONE"
          ? "#A855F7"
          : scenario.hazard_type === "LANDSLIDE"
            ? "#FFB020"
            : "#00D4FF";
      const zoneFill =
        scenario.hazard_type === "CYCLONE"
          ? "#9333EA"
          : scenario.hazard_type === "LANDSLIDE"
            ? "#D97706"
            : "#0088cc";

      L.circle([scenario.center_lat, scenario.center_lng], {
        radius: scenario.radius_meters,
        color: zoneColor,
        weight: 2,
        dashArray: "6 6",
        fillColor: zoneFill,
        fillOpacity: 0.16,
      })
        .bindPopup(
          `<div style="font-size:12px;">
            <strong style="color:${zoneColor};">[SIMULATED] ${scenario.name}</strong><br/>
            Hazard: ${scenario.hazard_type} · Severity ${scenario.severity_level}/5<br/>
            Radius: ${scenario.radius_meters} m<br/>
            Status: ${scenario.status}<br/>
            <em>Virtual simulation overlay only</em>
          </div>`
        )
        .addTo(group);

      // Inner high-risk core zone
      L.circle([scenario.center_lat, scenario.center_lng], {
        radius: scenario.radius_meters * 0.45,
        color: "#FF3B4E",
        weight: 1,
        fillColor: "#FF3B4E",
        fillOpacity: 0.14,
      }).addTo(group);
    }

    // 2. Physical LoRa link line between Node A and Node B
    const nodeA = devices.find((d) => d.id === "NODE-A-TX-01");
    const nodeB = devices.find((d) => d.id === "NODE-B-GW-01");
    if (layers.hardwareNodes && nodeA && nodeB) {
      L.polyline(
        [
          [nodeA.latitude, nodeA.longitude],
          [nodeB.latitude, nodeB.longitude],
        ],
        {
          color: "#10B981",
          weight: 3,
          dashArray: "8 6",
          opacity: 0.85,
        }
      )
        .bindPopup(
          `<div style="font-size:12px;">
            <strong style="color:#10B981;">Direct LoRa Link (Node A → Node B)</strong><br/>
            RSSI: ${nodeA.last_rssi ?? -78} dBm · SNR: ${nodeA.last_snr ?? 8.2} dB<br/>
            <em>Point-to-point prototype link</em>
          </div>`
        )
        .addTo(group);
    }

    // 3. Devices (Physical vs Virtual)
    for (const d of devices) {
      if (d.source_type === "HARDWARE" && !layers.hardwareNodes) continue;
      if (d.source_type === "SIMULATION" && !layers.virtualNodes) continue;

      const isHw = d.source_type === "HARDWARE";
      const bg = isHw ? "#10B981" : "#A855F7";
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:8px;background:${bg};border:2px solid #050B16;display:flex;align-items:center;justify-content:center;color:#050B16;font-weight:800;font-size:11px;box-shadow:0 0 14px ${bg}88;">${
          d.role === "GATEWAY" ? "GW" : d.role === "TRANSMITTER" ? "A" : "V"
        }</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([d.latitude, d.longitude], { icon })
        .bindPopup(
          `<div style="font-size:12px;min-width:190px;">
            <strong style="color:${bg};">${d.name}</strong><br/>
            <span style="font-size:10px;text-transform:uppercase;">${isHw ? "PHYSICAL ESP32" : "VIRTUAL SIMULATION NODE"}</span><br/>
            Status: <b>${d.status}</b> · Battery: <b>${d.battery_pct}%</b><br/>
            GPS Fix: ${d.gps_fix ? "YES" : "NO"} · Queue: ${d.pending_queue_count}<br/>
            Last RSSI: ${d.last_rssi ?? "N/A"} dBm
          </div>`
        )
        .addTo(group);
    }

    // 4. Rescue Teams
    if (layers.teams) {
      for (const team of teams) {
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:26px;height:26px;border-radius:999px;background:#00D4FF;border:2px solid #050B16;display:flex;align-items:center;justify-content:center;color:#050B16;font-weight:900;font-size:11px;box-shadow:0 0 14px rgba(0,212,255,0.75);">R</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });

        L.marker([team.latitude, team.longitude], { icon })
          .bindPopup(
            `<div style="font-size:12px;min-width:180px;">
              <strong style="color:#00D4FF;">${team.name}</strong><br/>
              Specialty: ${team.specialty.replaceAll("_", " ")}<br/>
              Status: <b>${team.availability}</b> · ${team.members_count} personnel<br/>
              Radio: ${team.contact_channel}
            </div>`
          )
          .addTo(group);
      }
    }

    // 5. Emergency SOS Alerts
    if (layers.alerts) {
      for (const a of alerts) {
        const priority = a.override_priority ?? a.ai_priority;
        const color =
          priority === "CRITICAL"
            ? "#FF3B4E"
            : priority === "HIGH"
              ? "#FFB020"
              : "#38BDF8";
        const isResolved = a.status === "RESOLVED";
        const icon = L.divIcon({
          className: "",
          html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
            ${
              !isResolved
                ? `<span class="sos-pulse" style="position:absolute;inset:0;border-radius:999px;background:${color};opacity:0.55;"></span>`
                : ""
            }
            <span style="position:relative;width:14px;height:14px;border-radius:999px;background:${
              isResolved ? "#10B981" : color
            };border:2px solid white;"></span>
          </div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        L.marker([a.latitude, a.longitude], { icon })
          .bindPopup(
            `<div style="font-size:12px;min-width:210px;">
              <strong style="color:${color};">${a.event_id} (${priority})</strong><br/>
              <span style="font-size:10px;color:${
                a.source_type === "HARDWARE" ? "#6EE7B7" : "#D8B4FE"
              };">[${a.source_type}]</span> <b>${a.title}</b><br/>
              Affected: ${a.affected_people} · Status: ${a.status}<br/>
              ACK: ${a.ack_status} · Sync: ${a.sync_status}<br/>
              <span style="font-size:11px;color:#94A3B8;">AI Score: ${a.ai_score}/100</span>
            </div>`
          )
          .addTo(group);
      }
    }
  }, [alerts, devices, teams, scenario, layers]);

  return (
    <div
      ref={containerRef}
      className="leaflet-dark-tiles h-[560px] w-full rounded-2xl overflow-hidden border border-cyan-400/20"
    />
  );
}
