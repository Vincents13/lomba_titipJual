"use client";

import { useEffect } from "react";
import { divIcon } from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Koordinat, PropsPeta } from "./peta";

const ikonPin = divIcon({
  className: "titipjual-pin",
  html: '<div style="width:24px;height:24px;border:3px solid white;border-radius:50% 50% 50% 0;background:var(--aksen);transform:rotate(-45deg);box-shadow:0 2px 6px #0005"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
  popupAnchor: [0, -24],
});

function Interaksi({ pusat, onPilih }: { pusat: Koordinat; onPilih?: PropsPeta["onPilih"] }) {
  const peta = useMap();
  useEffect(() => { peta.panTo([pusat.lat, pusat.lng]); }, [peta, pusat.lat, pusat.lng]);
  useMapEvents({ click: (e) => onPilih?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export default function PetaLeaflet({ pusat, pilihan, onPilih, pin = [], radiusKm }: PropsPeta) {
  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-garis">
      <MapContainer center={[pusat.lat, pusat.lng]} zoom={13} scrollWheelZoom={false} className="h-72 w-full sm:h-96">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'} maxZoom={19} />
        <Interaksi pusat={pusat} onPilih={onPilih} />
        {radiusKm !== undefined && radiusKm > 0 && <Circle center={[pusat.lat, pusat.lng]} radius={radiusKm * 1000} pathOptions={{ color: "#0f766e", fillOpacity: 0.08 }} />}
        {pin.map((p) => <Marker key={p.id} position={[p.lat, p.lng]} icon={ikonPin}><Popup>{p.nama}</Popup></Marker>)}
        {pilihan && <Marker position={[pilihan.lat, pilihan.lng]} icon={ikonPin} draggable={Boolean(onPilih)} eventHandlers={{ dragend: (e) => { const titik = e.target.getLatLng(); onPilih?.({ lat: titik.lat, lng: titik.lng }); } }}><Popup>Lokasi pilihan</Popup></Marker>}
      </MapContainer>
    </div>
  );
}
