"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/newCustomerForm";
import styles from "./NewCustomerWizard.module.css";

const view = { lat: 12.908, lng: 77.623 };

type Place = LatLng & { label: string };
type LeafletModule = typeof import("leaflet");

export function LocationField({
  value,
  onChange,
  invalid,
  error,
}: {
  value: LatLng | null;
  onChange: (next: LatLng) => void;
  invalid?: boolean;
  error?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const chosenLabel = useRef("");
  onChangeRef.current = onChange;
  valueRef.current = value;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [locateError, setLocateError] = useState("");

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    let cancelled = false;
    let map: LeafletMap | null = null;

    void import("leaflet").then((L) => {
      if (cancelled) return;
      leafletRef.current = L;
      const start = valueRef.current ?? view;
      map = L.map(el, { zoomControl: true, scrollWheelZoom: false }).setView(
        [start.lat, start.lng],
        valueRef.current ? 16 : 12,
      );
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 20,
      }).addTo(map);
      map.on("click", (event) => {
        onChangeRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
      });
      mapRef.current = map;
      if (valueRef.current) pinAt(L, map, valueRef.current);
      window.setTimeout(() => map?.invalidateSize(), 0);
    });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !value) return;
    pinAt(L, map, value);
    const zoom = Math.max(map.getZoom(), 16);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) map.setView([value.lat, value.lng], zoom);
    else map.flyTo([value.lat, value.lng], zoom, { duration: 0.35 });
  }, [value]);

  useEffect(() => {
    if (query === chosenLabel.current) return;
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearchError("");
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      setSearchError("");
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("limit", "5");
      url.searchParams.set("q", q);
      fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } })
        .then(async (response) => {
          if (!response.ok) throw new Error("search failed");
          const rows = (await response.json()) as { display_name?: string; lat?: string; lon?: string }[];
          setResults(
            rows.flatMap((row) => {
              const lat = Number(row.lat);
              const lng = Number(row.lon);
              if (!row.display_name || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
              return [{ lat, lng, label: row.display_name }];
            }),
          );
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setResults([]);
          setSearchError("Could not search right now. Tap the map to drop a pin.");
        })
        .finally(() => setSearching(false));
    }, 400);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  function choose(place: Place) {
    chosenLabel.current = place.label;
    setQuery(place.label);
    setResults([]);
    onChange({ lat: place.lat, lng: place.lng });
  }

  function locate() {
    setLocateError("");
    if (!navigator.geolocation) {
      setLocateError("This browser cannot detect your location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => onChange({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setLocateError("Location permission was denied. Search or tap the map instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className={styles.field} data-invalid={invalid ? "true" : "false"}>
      <label htmlFor="place">Map location</label>
      <input
        id="place"
        type="search"
        autoComplete="off"
        placeholder="Search for a place"
        value={query}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={error ? "location-error" : "location-hint"}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <p id="location-hint" className={styles.hint}>
        Search for the place, or tap the map to drop a pin.
      </p>
      {searching ? <p className={styles.hint}>Searching…</p> : null}
      {searchError ? <p className={styles.error}>{searchError}</p> : null}
      {results.length > 0 ? (
        <div className={styles.results} role="listbox" aria-label="Places">
          {results.map((place) => (
            <button key={`${place.lat},${place.lng}`} type="button" role="option" onClick={() => choose(place)}>
              {place.label}
            </button>
          ))}
        </div>
      ) : null}
      <div ref={frameRef} className={styles.frame} />
      <button type="button" className={styles.locate} onClick={locate}>
        Use my location
      </button>
      {locateError ? <p className={styles.error}>{locateError}</p> : null}
      {value ? (
        <p className={styles.hint}>
          Pinned at {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </p>
      ) : null}
      {error ? (
        <p id="location-error" className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function pinAt(L: LeafletModule, map: LeafletMap, next: LatLng) {
  const icon = L.divIcon({
    className: "leaflet-div-icon xdog-pin",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
  const holder = map as LeafletMap & { xdogPin?: Marker };
  if (!holder.xdogPin) {
    holder.xdogPin = L.marker([next.lat, next.lng], { icon, keyboard: false }).addTo(map);
  } else {
    holder.xdogPin.setLatLng([next.lat, next.lng]);
  }
}
