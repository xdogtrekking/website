"use client";

import { useEffect, useRef, useState } from "react";
import { mapsApiKey } from "@/lib/maps";
import type { LatLng } from "@/lib/newCustomerForm";
import { Icon } from "@/components/Icon";
import { Shimmer } from "@/components/Shimmer";
import { airbnbMapStyle, mapCanvas } from "./airbnbMapStyle";
import styles from "./NewCustomerWizard.module.css";

const view = { lat: 12.908, lng: 77.623 };
const AUTH_FAILURE = "xdog-maps-auth-failure";

type Suggestion = {
  id: string;
  label: string;
  prediction: google.maps.places.PlacePrediction;
};

type MapsHost = Window & {
  gm_authFailure?: () => void;
  xdogGoogleMapsReady?: () => void;
};

let mapsPromise: Promise<void> | null = null;

function loadGoogleMaps(key: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps loads in the browser."));
  }
  if (window.google?.maps?.Map) return Promise.resolve();
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise((resolve, reject) => {
    const host = window as MapsHost;
    host.gm_authFailure = () => {
      window.dispatchEvent(new Event(AUTH_FAILURE));
      mapsPromise = null;
      reject(new Error("Google Maps rejected the API key."));
    };
    host.xdogGoogleMapsReady = () => {
      delete host.xdogGoogleMapsReady;
      resolve();
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&callback=xdogGoogleMapsReady`;
    script.async = true;
    script.onerror = () => {
      mapsPromise = null;
      delete host.xdogGoogleMapsReady;
      reject(new Error("Google Maps failed to load."));
    };
    document.head.append(script);
  });
  return mapsPromise;
}

type HtmlPin = google.maps.OverlayView & {
  setPosition: (next: google.maps.LatLngLiteral) => void;
};

function createHtmlPin(map: google.maps.Map, position: google.maps.LatLngLiteral, onMove: (next: LatLng) => void): HtmlPin {
  let pos = new google.maps.LatLng(position);
  let el: HTMLButtonElement | null = null;
  let dragging = false;
  const overlay = new google.maps.OverlayView();

  overlay.onAdd = () => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = styles.airbnbPin;
    pin.style.position = "absolute";
    pin.textContent = "Here";
    pin.title = "Selected location";
    pin.setAttribute("aria-label", "Selected location. Drag to adjust.");
    el = pin;

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      pin.classList.remove(styles.airbnbPinActive);
      if (pin.hasPointerCapture(event.pointerId)) pin.releasePointerCapture(event.pointerId);
      map.setOptions({ gestureHandling: "cooperative" });
      onMove({ lat: pos.lat(), lng: pos.lng() });
    };

    pin.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      dragging = true;
      pin.classList.add(styles.airbnbPinActive);
      pin.setPointerCapture(event.pointerId);
      map.setOptions({ gestureHandling: "none" });
    });
    pin.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const projection = overlay.getProjection();
      if (!projection) return;
      const rect = map.getDiv().getBoundingClientRect();
      const next = projection.fromContainerPixelToLatLng(
        new google.maps.Point(event.clientX - rect.left, event.clientY - rect.top),
      );
      if (!next) return;
      pos = next;
      overlay.draw();
    });
    pin.addEventListener("pointerup", endDrag);
    pin.addEventListener("pointercancel", endDrag);
    pin.addEventListener("click", (event) => event.stopPropagation());
    overlay.getPanes()?.overlayMouseTarget.appendChild(pin);
  };

  overlay.draw = () => {
    if (!el) return;
    const point = overlay.getProjection()?.fromLatLngToDivPixel(pos);
    if (!point) return;
    el.style.left = `${point.x}px`;
    el.style.top = `${point.y}px`;
  };

  overlay.onRemove = () => {
    if (dragging) map.setOptions({ gestureHandling: "cooperative" });
    el?.remove();
    el = null;
  };

  const pin = overlay as HtmlPin;
  pin.setPosition = (next) => {
    pos = new google.maps.LatLng(next);
    overlay.draw();
  };
  overlay.setMap(map);
  return pin;
}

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
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<HtmlPin | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const chosenLabel = useRef("");
  const sessionRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const searchId = useRef(0);
  onChangeRef.current = onChange;
  valueRef.current = value;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [noMatches, setNoMatches] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [locateError, setLocateError] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    const onFail = () => setMapError("The map could not load. Reload the page and try again.");
    window.addEventListener(AUTH_FAILURE, onFail);
    return () => window.removeEventListener(AUTH_FAILURE, onFail);
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    let cancelled = false;

    void loadGoogleMaps(mapsApiKey)
      .then(async () => {
        await google.maps.importLibrary("maps");
        await google.maps.importLibrary("places");
        if (cancelled) return;
        const start = valueRef.current ?? view;
        const map = new google.maps.Map(el, {
          center: start,
          zoom: valueRef.current ? 16 : 12,
          renderingType: "RASTER",
          styles: airbnbMapStyle,
          colorScheme: "LIGHT",
          backgroundColor: mapCanvas,
          clickableIcons: false,
          scrollwheel: false,
          gestureHandling: "cooperative",
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: true,
        });
        map.addListener("click", (event: google.maps.MapMouseEvent) => {
          if (!event.latLng) return;
          onChangeRef.current({ lat: event.latLng.lat(), lng: event.latLng.lng() });
        });
        google.maps.event.addListenerOnce(map, "idle", () => {
          if (cancelled) return;
          const current = valueRef.current;
          if (current) pinAt(map, current);
        });
        mapRef.current = map;
        if (valueRef.current) pinAt(map, valueRef.current);
        setMapReady(true);
      })
      .catch(() => {
        if (!cancelled) setMapError("The map could not load. Reload the page and try again.");
      });

    return () => {
      cancelled = true;
      setMapReady(false);
      const map = mapRef.current;
      const marker = markerRef.current;
      if (map) google.maps.event.clearInstanceListeners(map);
      if (marker) {
        google.maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
      }
      mapRef.current = null;
      markerRef.current = null;
      el.replaceChildren();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    pinAt(map, value);
  }, [value]);

  useEffect(() => {
    if (query === chosenLabel.current) return;
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setNoMatches(false);
      setSearchError("");
      setSearching(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const requestId = ++searchId.current;
      setSearching(true);
      setSearchError("");
      setNoMatches(false);
      void (async () => {
        try {
          await loadGoogleMaps(mapsApiKey);
          const places = (await google.maps.importLibrary("places")) as google.maps.PlacesLibrary;
          if (cancelled || requestId !== searchId.current) return;
          if (!sessionRef.current) sessionRef.current = new places.AutocompleteSessionToken();
          const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: q,
            sessionToken: sessionRef.current,
            includedRegionCodes: ["in"],
            region: "in",
            language: "en",
          });
          if (cancelled || requestId !== searchId.current) return;
          const next = suggestions.flatMap((suggestion) => {
            const prediction = suggestion.placePrediction;
            if (!prediction) return [];
            return [{ id: prediction.placeId, label: prediction.text.toString(), prediction }];
          });
          setResults(next);
          setNoMatches(next.length === 0);
        } catch {
          if (cancelled || requestId !== searchId.current) return;
          setResults([]);
          setNoMatches(false);
          setSearchError("Could not search right now. Tap the map to drop a pin.");
        } finally {
          if (!cancelled && requestId === searchId.current) setSearching(false);
        }
      })();
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  async function choose(suggestion: Suggestion) {
    setSearchError("");
    setChoosing(true);
    try {
      const place = suggestion.prediction.toPlace();
      await place.fetchFields({ fields: ["location", "formattedAddress"] });
      const loc = place.location;
      if (!loc) {
        setSearchError("That place has no map point. Tap the map to drop a pin.");
        return;
      }
      const label = place.formattedAddress || suggestion.label;
      chosenLabel.current = label;
      setQuery(label);
      setResults([]);
      setNoMatches(false);
      sessionRef.current = null;
      onChange({ lat: loc.lat(), lng: loc.lng() });
    } catch {
      setSearchError("Could not open that place. Tap the map to drop a pin.");
    } finally {
      setChoosing(false);
    }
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

  function pinAt(map: google.maps.Map, next: LatLng) {
    const position = { lat: next.lat, lng: next.lng };
    if (!markerRef.current) {
      markerRef.current = createHtmlPin(map, position, (next) => onChangeRef.current(next));
    } else {
      markerRef.current.setPosition(position);
    }
    const zoom = Math.max(map.getZoom() ?? 12, 16);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      map.setCenter(position);
      map.setZoom(zoom);
    } else {
      map.panTo(position);
      if ((map.getZoom() ?? 0) < 16) map.setZoom(zoom);
    }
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
        aria-autocomplete="list"
        aria-expanded={results.length > 0}
        aria-controls="place-results"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <p id="location-hint" className={styles.hint}>
        Search for the place, tap the map, or drag the pin.
      </p>
      {searching || choosing ? <p className={styles.hint}>{choosing ? "Opening place…" : "Searching…"}</p> : null}
      {searchError ? <p className={styles.error}>{searchError}</p> : null}
      {noMatches && !searching ? <p className={styles.hint}>No places found. Tap the map to drop a pin.</p> : null}
      {results.length > 0 ? (
        <div id="place-results" className={styles.results} role="listbox" aria-label="Places">
          {results.map((place) => (
            <button
              key={place.id}
              type="button"
              role="option"
              disabled={choosing}
              onClick={() => void choose(place)}
            >
              {place.label}
            </button>
          ))}
        </div>
      ) : null}
      <div
        className={styles.frame}
        data-state={mapError ? "error" : mapReady ? "ready" : "loading"}
        aria-busy={!mapReady && !mapError ? true : undefined}
      >
        <div ref={frameRef} className={styles.map} />
        {!mapReady && !mapError ? <Shimmer className={styles.mapHold} /> : null}
      </div>
      {mapError ? <p className={styles.error}>{mapError}</p> : null}
      <button type="button" className={styles.locate} onClick={locate}>
        <Icon name="my-location" size={18} />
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
