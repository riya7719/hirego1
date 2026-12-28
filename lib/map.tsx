"use client";
import { useEffect, useRef } from "react";
import type { Map as LMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/sb";

/** OpenStreetMap with one draggable pin. Tap the map or drag the pin to move it. `onChange` must be stable (a state setter). */
export function MapPicker({ value, onChange }: { value: LatLng; onChange: (p: LatLng) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const pin = useRef<Marker | null>(null);

  useEffect(() => {
    let dead = false;
    import("leaflet").then((L) => {
      if (dead || !el.current) return;
      const m = L.map(el.current).setView([value.lat, value.lng], 15);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
      const icon = L.divIcon({ html: '<div style="font-size:34px;line-height:1">📍</div>', className: "", iconSize: [34, 34], iconAnchor: [17, 32] });
      const p = L.marker([value.lat, value.lng], { draggable: true, icon }).addTo(m);
      p.on("dragend", () => { const { lat, lng } = p.getLatLng(); onChange({ lat, lng }); });
      m.on("click", (e) => { p.setLatLng(e.latlng); onChange({ lat: e.latlng.lat, lng: e.latlng.lng }); });
      map.current = m;
      pin.current = p;
    });
    return () => { dead = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map is created once; later moves handled below
  }, []);

  useEffect(() => {
    const p = pin.current?.getLatLng();
    if (p && (p.lat !== value.lat || p.lng !== value.lng)) {
      pin.current!.setLatLng([value.lat, value.lng]);
      map.current!.setView([value.lat, value.lng], 16);
    }
  }, [value]);

  return <div ref={el} className="h-64 rounded-2xl overflow-hidden border border-gray-200 z-0 relative" />;
}
