"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { apiFetch } from "@/lib/api";

type Tracker = {
  id: string;
  provider: string;
  deviceId: string;
  status: string;
  lastLat?: string | number | null;
  lastLng?: string | number | null;
  lastSeenAt?: string | null;
  vehicle?: { id: string; brand: string; model: string; plate: string } | null;
};
type Position = { latitude: string | number; longitude: string | number; speed?: string | number | null; recordedAt: string };

const STATUS_COLORS: Record<string, string> = { ACTIVE: "#16a34a", INACTIVE: "#9ca3af", DISCONNECTED: "#dc2626" };
const STATUS_LABELS: Record<string, string> = { ACTIVE: "Actif", INACTIVE: "Inactif", DISCONNECTED: "Deconnecte" };

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://a.tile.openstreetmap.org/{z}/{x}/{y}.png", "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "(c) OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === "string" ? parseFloat(v) : v;
  return Number.isFinite(n) ? n : null;
}

export default function MapPage() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [trackers, setTrackers] = useState<Tracker[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    apiFetch<Tracker[]>("/trackers").then(setTrackers).catch((e) => setError(e.message));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;
    mapRef.current = new maplibregl.Map({
      container: mapContainer.current,
      style: OSM_STYLE,
      center: [2.3522, 48.8566],
      zoom: 5,
    });
    mapRef.current.addControl(new maplibregl.NavigationControl(), "top-right");
    return () => { mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  // draw last-position markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    const bounds = new maplibregl.LngLatBounds();
    let any = false;
    trackers.forEach((t) => {
      const lat = num(t.lastLat), lng = num(t.lastLng);
      if (lat === null || lng === null) return;
      any = true;
      const el = document.createElement("div");
      el.style.cssText = `width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 4px rgba(0,0,0,.4);cursor:pointer;background:${STATUS_COLORS[t.status] ?? "#6b7280"}`;
      const label = t.vehicle ? `${t.vehicle.brand} ${t.vehicle.model} (${t.vehicle.plate})` : t.deviceId;
      const popup = new maplibregl.Popup({ offset: 12 }).setHTML(`<strong>${label}</strong><br/>${STATUS_LABELS[t.status] ?? t.status}<br/><small>${t.lastSeenAt ? new Date(t.lastSeenAt).toLocaleString("fr-FR") : ""}</small>`);
      const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).setPopup(popup).addTo(map);
      el.addEventListener("click", () => setSelected(t.id));
      markersRef.current.push(marker);
      bounds.extend([lng, lat]);
    });
    if (any) map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 600 });
  }, [trackers]);

  // trip replay for selected tracker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const clear = () => {
      if (map.getLayer("trip-line")) map.removeLayer("trip-line");
      if (map.getSource("trip")) map.removeSource("trip");
    };
    if (!selected) { clear(); return; }
    apiFetch<{ items: Position[] }>(`/trackers/${selected}/positions?limit=2000`).then((res) => {
      const coords = res.items
        .slice()
        .reverse()
        .map((p) => [num(p.longitude), num(p.latitude)])
        .filter((c) => c[0] !== null && c[1] !== null) as [number, number][];
      clear();
      if (coords.length < 2) return;
      map.addSource("trip", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } });
      map.addLayer({ id: "trip-line", type: "line", source: "trip", paint: { "line-color": "#2563eb", "line-width": 4, "line-opacity": 0.8 } });
      const b = new maplibregl.LngLatBounds();
      coords.forEach((c) => b.extend(c));
      map.fitBounds(b, { padding: 80, maxZoom: 15, duration: 600 });
    }).catch((e) => setError(e.message));
  }, [selected]);

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-800">&larr; Tableau de bord</Link>
          <h1 className="text-xl font-semibold">Carte GPS</h1>
        </div>
        <Link href="/trackers" className="text-sm rounded bg-gray-900 text-white px-3 py-1.5 hover:bg-gray-700">Gerer les traceurs</Link>
      </div>
      {error && <div className="mx-6 mt-4 rounded bg-red-50 text-red-700 px-4 py-2 text-sm">{error}</div>}
      <div className="flex gap-4 p-4" style={{ height: "calc(100vh - 65px)" }}>
        <aside className="w-72 shrink-0 overflow-auto rounded-lg bg-white border p-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-medium text-sm">Traceurs ({trackers.length})</h2>
            {selected && <button onClick={() => setSelected(null)} className="text-xs text-blue-600 hover:underline">Effacer trajet</button>}
          </div>
          <ul className="space-y-1">
            {trackers.map((t) => {
              const hasPos = num(t.lastLat) !== null && num(t.lastLng) !== null;
              return (
                <li key={t.id}>
                  <button
                    onClick={() => setSelected(t.id === selected ? null : t.id)}
                    className={`w-full text-left rounded px-2 py-2 text-sm border ${t.id === selected ? "border-blue-500 bg-blue-50" : "border-transparent hover:bg-gray-50"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span style={{ background: STATUS_COLORS[t.status] ?? "#6b7280" }} className="inline-block w-2.5 h-2.5 rounded-full" />
                      <span className="font-medium truncate">{t.vehicle ? `${t.vehicle.brand} ${t.vehicle.model}` : t.deviceId}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">{t.vehicle?.plate ?? t.provider} - {STATUS_LABELS[t.status] ?? t.status}{!hasPos ? " - sans position" : ""}</div>
                  </button>
                </li>
              );
            })}
            {trackers.length === 0 && <li className="text-sm text-gray-400 px-2 py-4 text-center">Aucun traceur</li>}
          </ul>
        </aside>
        <div ref={mapContainer} className="flex-1 rounded-lg overflow-hidden border" />
      </div>
    </main>
  );
}
