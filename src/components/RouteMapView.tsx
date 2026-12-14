import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Layers, MapPin, Navigation } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

interface PolylineLike {
  setMap: (map: unknown | null) => void;
  getMap: () => unknown | null;
  setOptions: (options: { strokeColor?: string; strokeWeight?: number; strokeOpacity?: number }) => void;
}

interface ComputedRouteLike {
  createPolylines: () => PolylineLike[];
  viewport?: unknown;
  distanceMeters?: number;
  durationMillis?: number;
}

interface RoutesLibraryLike {
  Route: {
    computeRoutes: (request: {
      origin: LatLngPoint;
      destination: LatLngPoint;
      travelMode: string;
      fields: string[];
    }) => Promise<{ routes?: ComputedRouteLike[] }>;
  };
}

interface RouteOverlayProps {
  origin: LatLngPoint | null;
  destination: LatLngPoint | null;
  onRouteComputed?: (summary: { distanceKm: number; durationMin: number }) => void;
}

type MapProviderMode = 'street' | 'apple' | 'google';
type TileStyle = 'street' | 'satellite' | 'dark';

const TILE_LAYERS: Record<TileStyle, { url: string; attribution: string; label: string }> = {
  street: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Street',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
    label: 'Satellite',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Dark',
  },
};

declare global {
  interface Window {
    mapkit?: {
      init: (opts: { authorizationCallback: (done: (token: string) => void) => void }) => void;
      Map: new (
        el: HTMLElement,
        opts?: { center?: unknown; showsZoomControl?: boolean; colorScheme?: string }
      ) => {
        destroy?: () => void;
        addAnnotations: (items: unknown[]) => void;
        addOverlays: (items: unknown[]) => void;
        showItems: (items: unknown[], opts?: { animate?: boolean }) => void;
      };
      Coordinate: new (lat: number, lng: number) => unknown;
      MarkerAnnotation: new (coord: unknown, opts?: { color?: string; title?: string }) => unknown;
      PolylineOverlay: new (coords: unknown[], opts?: { style?: unknown }) => unknown;
      Style: new (opts?: { lineWidth?: number; strokeColor?: string; strokeOpacity?: number }) => unknown;
    };
  }
}

function serializePoint(pt: LatLngPoint | null): string {
  if (!pt) return '';
  return `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
}

function calcHaversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 100) / 100;
}

export function buildAppleMapsRouteUrl(dest: LatLngPoint, origin?: LatLngPoint | null): string {
  if (origin) {
    return `https://maps.apple.com/?saddr=${origin.lat},${origin.lng}&daddr=${dest.lat},${dest.lng}&dirflg=d`;
  }
  return `https://maps.apple.com/?daddr=${dest.lat},${dest.lng}&dirflg=d`;
}

export function buildGoogleMapsRouteUrl(dest: LatLngPoint, origin?: LatLngPoint | null): string {
  const base = `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&travelmode=driving`;
  return origin ? `${base}&origin=${origin.lat},${origin.lng}` : base;
}

function makePinIcon(bg: string, label: string, pulse = false): L.DivIcon {
  return L.divIcon({
    className: 'cafe247-driver-pin',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
      ${
        pulse
          ? `<span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:${bg};opacity:0.28;animation:ping 1.6s cubic-bezier(0,0,0.2,1) infinite;"></span>`
          : ''
      }
      <div style="min-width:28px;height:28px;padding:0 8px;border-radius:9999px;background:${bg};border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap;font-family:system-ui,sans-serif;">
        ${label}
      </div>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function loadAppleMapKitScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.mapkit) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-apple-mapkit="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Apple MapKit JS')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';
    script.crossOrigin = 'anonymous';
    script.dataset.appleMapkit = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Apple MapKit JS'));
    document.head.appendChild(script);
  });
}

const RouteOverlay: React.FC<RouteOverlayProps> = ({ origin, destination, onRouteComputed }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibraryLike | null;

  const polylinesRef = useRef<PolylineLike[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onSummaryRef = useRef(onRouteComputed);

  const [routeError, setRouteError] = useState<string | null>(null);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onSummaryRef.current = onRouteComputed;
  });

  const originKey = serializePoint(origin);
  const destKey = serializePoint(destination);

  useEffect(() => {
    if (!originKey || !destKey || !routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      return;
    }

    const requestKey = `${originKey}->${destKey}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    lastFetchedKeyRef.current = requestKey;
    setRouteError(null);

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    routesLib.Route.computeRoutes({
      origin: originRef.current!,
      destination: destinationRef.current!,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          setRouteError('No driving route returned for these coordinates.');
          return;
        }
        const primary = routes[0];
        const lines = primary.createPolylines();
        lines.forEach((line) => {
          line.setOptions({ strokeColor: '#6D28D9', strokeWeight: 5, strokeOpacity: 0.9 });
          line.setMap(map);
        });
        polylinesRef.current = lines;

        if (primary.viewport && typeof (map as unknown as { fitBounds?: (b: unknown) => void }).fitBounds === 'function') {
          (map as unknown as { fitBounds: (b: unknown) => void }).fitBounds(primary.viewport);
        }

        onSummaryRef.current?.({
          distanceKm: Number(((primary.distanceMeters ?? 0) / 1000).toFixed(2)),
          durationMin: Math.max(1, Math.round((primary.durationMillis ?? 0) / 60000)),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setRouteError('Unable to compute Google route.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  if (!routeError) return null;

  return (
    <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 dark:bg-[#171426]/95 border border-orange-200 dark:border-orange-900 px-3 py-2 text-xs text-orange-800 dark:text-orange-200 shadow-sm">
      {routeError}
    </div>
  );
};

interface RouteMapViewProps {
  driverLocation?: LatLngPoint | null;
  pickupLocation?: LatLngPoint | null;
  pickupLabel?: string;
  dropoffLocation?: LatLngPoint | null;
  dropoffLabel?: string;
  heightClass?: string;
  onRouteComputed?: (summary: { distanceKm: number; durationMin: number }) => void;
}

export const RouteMapView: React.FC<RouteMapViewProps> = ({
  driverLocation,
  pickupLocation,
  pickupLabel = 'Pickup Store',
  dropoffLocation,
  dropoffLabel = 'Customer Drop',
  heightClass = 'h-[360px]',
  onRouteComputed,
}) => {
  const { nightMode } = useDriverData();
  const googleApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
  const appleToken = useMemo(() => {
    const envToken = (import.meta.env.VITE_APPLE_MAPS_TOKEN as string | undefined)?.trim() ?? '';
    if (envToken) return envToken;
    try {
      return window.localStorage.getItem('cafe247_apple_maps_token')?.trim() ?? '';
    } catch {
      return '';
    }
  }, []);

  const [provider, setProvider] = useState<MapProviderMode>(
    appleToken ? 'apple' : googleApiKey ? 'google' : 'street'
  );
  const [tileStyle, setTileStyle] = useState<TileStyle>(nightMode ? 'dark' : 'street');
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null);
  const [osrmSummary, setOsrmSummary] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  const [appleError, setAppleError] = useState<string | null>(null);

  const leafletContainerRef = useRef<HTMLDivElement | null>(null);
  const appleContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onRouteRef = useRef(onRouteComputed);

  useEffect(() => {
    onRouteRef.current = onRouteComputed;
  }, [onRouteComputed]);

  useEffect(() => {
    setTileStyle((prev) => {
      if (prev === 'satellite') return prev;
      return nightMode ? 'dark' : 'street';
    });
  }, [nightMode]);

  const center: LatLngPoint =
    driverLocation ??
    pickupLocation ??
    dropoffLocation ?? { lat: 12.9716, lng: 77.5946 };

  const routeOrigin = driverLocation ?? pickupLocation ?? null;
  const routeDestination = dropoffLocation ?? pickupLocation ?? null;
  const navDest = dropoffLocation ?? pickupLocation ?? null;

  // OSRM live road routing for Street & Apple Maps modes
  const routeKey = [driverLocation, pickupLocation, dropoffLocation]
    .filter(Boolean)
    .map((p) => `${p!.lat.toFixed(5)},${p!.lng.toFixed(5)}`)
    .join('|');

  useEffect(() => {
    const waypoints: LatLngPoint[] = [];
    if (driverLocation && pickupLocation && dropoffLocation) {
      waypoints.push(driverLocation, pickupLocation, dropoffLocation);
    } else if (driverLocation && dropoffLocation) {
      waypoints.push(driverLocation, dropoffLocation);
    } else if (pickupLocation && dropoffLocation) {
      waypoints.push(pickupLocation, dropoffLocation);
    } else if (driverLocation && pickupLocation) {
      waypoints.push(driverLocation, pickupLocation);
    }

    if (waypoints.length < 2) {
      setRouteCoords(null);
      setOsrmSummary(null);
      return;
    }

    let cancelled = false;
    const coordStr = waypoints.map((p) => `${p.lng},${p.lat}`).join(';');
    fetch(`https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const route = data?.routes?.[0];
        if (!route?.geometry?.coordinates) return;
        const latLngs = (route.geometry.coordinates as [number, number][]).map(
          ([lng, lat]) => [lat, lng] as [number, number]
        );
        const summary = {
          distanceKm: Number((route.distance / 1000).toFixed(2)),
          durationMin: Math.max(1, Math.round(route.duration / 60)),
        };
        setRouteCoords(latLngs);
        setOsrmSummary(summary);
        onRouteRef.current?.(summary);
      })
      .catch(() => {
        if (cancelled) return;
        const dist = calcHaversineKm(waypoints[0], waypoints[waypoints.length - 1]);
        const summary = {
          distanceKm: dist,
          durationMin: Math.max(2, Math.round((dist / 22) * 60 + 2)),
        };
        setOsrmSummary(summary);
        onRouteRef.current?.(summary);
      });

    return () => {
      cancelled = true;
    };
  }, [routeKey]);

  // Initialize Leaflet map when in 'street' mode
  useEffect(() => {
    if (provider !== 'street' || !leafletContainerRef.current) return;

    const map = L.map(leafletContainerRef.current, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: true,
    });

    const cfg = TILE_LAYERS[tileStyle];
    const tile = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
    const group = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    tileLayerRef.current = tile;
    overlayGroupRef.current = group;

    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      leafletMapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, [provider]);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const cfg = TILE_LAYERS[tileStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [tileStyle]);

  useEffect(() => {
    const map = leafletMapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group || provider !== 'street') return;

    group.clearLayers();
    const boundsPoints: [number, number][] = [];

    if (routeCoords && routeCoords.length >= 2) {
      L.polyline(routeCoords, { color: '#6D28D9', weight: 5, opacity: 0.92 }).addTo(group);
    } else {
      const pts = [driverLocation, pickupLocation, dropoffLocation].filter(Boolean) as LatLngPoint[];
      if (pts.length >= 2) {
        L.polyline(
          pts.map((p) => [p.lat, p.lng] as [number, number]),
          { color: '#6D28D9', weight: 4, dashArray: '6 6', opacity: 0.85 }
        ).addTo(group);
      }
    }

    if (driverLocation) {
      L.marker([driverLocation.lat, driverLocation.lng], {
        icon: makePinIcon('#6D28D9', 'You', true),
      })
        .bindPopup('<strong>Your Live GPS</strong>')
        .addTo(group);
      boundsPoints.push([driverLocation.lat, driverLocation.lng]);
    }

    if (pickupLocation) {
      L.marker([pickupLocation.lat, pickupLocation.lng], {
        icon: makePinIcon('#EA580C', 'Pickup'),
      })
        .bindPopup(`<strong>${pickupLabel}</strong>`)
        .addTo(group);
      boundsPoints.push([pickupLocation.lat, pickupLocation.lng]);
    }

    if (dropoffLocation) {
      L.marker([dropoffLocation.lat, dropoffLocation.lng], {
        icon: makePinIcon('#15803D', 'Drop'),
      })
        .bindPopup(`<strong>${dropoffLabel}</strong>`)
        .addTo(group);
      boundsPoints.push([dropoffLocation.lat, dropoffLocation.lng]);
    }

    if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 15, { animate: true });
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [40, 40], maxZoom: 16 });
    }
  }, [provider, driverLocation, pickupLocation, dropoffLocation, pickupLabel, dropoffLabel, routeCoords]);

  // Embedded Apple MapKit JS when provider === 'apple' and token configured
  useEffect(() => {
    if (provider !== 'apple' || !appleToken || !appleContainerRef.current) return;
    let disposed = false;
    let mkMap: { destroy?: () => void } | null = null;

    loadAppleMapKitScript()
      .then(() => {
        if (disposed || !window.mapkit || !appleContainerRef.current) return;
        try {
          window.mapkit.init({ authorizationCallback: (done) => done(appleToken) });
        } catch {
          // already initialized
        }
        const mk = window.mapkit;
        const map = new mk.Map(appleContainerRef.current, {
          center: new mk.Coordinate(center.lat, center.lng),
          showsZoomControl: true,
          colorScheme: nightMode ? 'dark' : 'light',
        });
        mkMap = map;

        const annotations: unknown[] = [];
        if (driverLocation) {
          annotations.push(
            new mk.MarkerAnnotation(new mk.Coordinate(driverLocation.lat, driverLocation.lng), {
              color: '#6D28D9',
              title: 'Your GPS',
            })
          );
        }
        if (pickupLocation) {
          annotations.push(
            new mk.MarkerAnnotation(new mk.Coordinate(pickupLocation.lat, pickupLocation.lng), {
              color: '#EA580C',
              title: pickupLabel,
            })
          );
        }
        if (dropoffLocation) {
          annotations.push(
            new mk.MarkerAnnotation(new mk.Coordinate(dropoffLocation.lat, dropoffLocation.lng), {
              color: '#15803D',
              title: dropoffLabel,
            })
          );
        }
        if (annotations.length > 0) {
          map.addAnnotations(annotations);
          map.showItems(annotations, { animate: true });
        }
        const linePts = (routeCoords && routeCoords.length >= 2
          ? routeCoords
          : [driverLocation, pickupLocation, dropoffLocation].filter(Boolean).map((p) => [p!.lat, p!.lng])
        ) as [number, number][];
        if (linePts.length >= 2) {
          map.addOverlays([
            new mk.PolylineOverlay(
              linePts.map(([lat, lng]) => new mk.Coordinate(lat, lng)),
              { style: new mk.Style({ lineWidth: 4, strokeColor: '#6D28D9', strokeOpacity: 0.9 }) }
            ),
          ]);
        }
        setAppleError(null);
      })
      .catch((err) => {
        if (!disposed) {
          setAppleError(err instanceof Error ? err.message : 'Unable to load Apple MapKit JS');
          setProvider('street');
        }
      });

    return () => {
      disposed = true;
      mkMap?.destroy?.();
    };
  }, [provider, appleToken, nightMode, driverLocation, pickupLocation, dropoffLocation, pickupLabel, dropoffLabel, routeCoords]);

  return (
    <div className="rounded-2xl overflow-hidden border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#F7F6FB] dark:bg-[#141122] border-b border-[#E8E5F3] dark:border-[#2A2442] text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
            <MapPin className="h-3.5 w-3.5 text-purple-700 dark:text-purple-400" />
            Live Route Map
          </span>
          {osrmSummary && (
            <span className="font-mono-num text-slate-600 dark:text-slate-300">
              {osrmSummary.distanceKm} km · ~{osrmSummary.durationMin} min
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {provider === 'street' && (
            <div className="inline-flex items-center rounded-lg border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#1E1933] p-0.5">
              <Layers className="w-3 h-3 text-slate-500 mx-1" />
              {(['street', 'satellite', 'dark'] as TileStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setTileStyle(style)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    tileStyle === style
                      ? 'bg-purple-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {TILE_LAYERS[style].label}
                </button>
              ))}
            </div>
          )}

          {(appleToken || googleApiKey) && (
            <div className="inline-flex items-center rounded-lg border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#1E1933] p-0.5">
              <button
                type="button"
                onClick={() => setProvider('street')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer ${
                  provider === 'street' ? 'bg-purple-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Live Map
              </button>
              {appleToken && (
                <button
                  type="button"
                  onClick={() => setProvider('apple')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer ${
                    provider === 'apple' ? 'bg-slate-900 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Apple Maps
                </button>
              )}
              {googleApiKey && (
                <button
                  type="button"
                  onClick={() => setProvider('google')}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer ${
                    provider === 'google' ? 'bg-purple-700 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Google
                </button>
              )}
            </div>
          )}

          {navDest && (
            <>
              <a
                href={buildAppleMapsRouteUrl(navDest, routeOrigin)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold whitespace-nowrap"
              >
                <Navigation className="w-3 h-3" />
                Apple Maps
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
              <a
                href={buildGoogleMapsRouteUrl(navDest, routeOrigin)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-semibold whitespace-nowrap"
              >
                <Navigation className="w-3 h-3" />
                Google Maps
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </>
          )}
        </div>
      </div>

      {appleError && (
        <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-200">
          {appleError} — falling back to Street map.
        </div>
      )}

      <div className={`relative w-full ${heightClass}`}>
        {provider === 'google' && googleApiKey ? (
          <APIProvider apiKey={googleApiKey} language="en" region="IN">
            <GoogleMap
              defaultCenter={center}
              defaultZoom={13}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {driverLocation && (
                <AdvancedMarker position={driverLocation} title="Your GPS Location">
                  <Pin background="#6D28D9" borderColor="#4C1D95" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              )}
              {pickupLocation && (
                <AdvancedMarker position={pickupLocation} title={pickupLabel}>
                  <Pin background="#EA580C" borderColor="#9A3412" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              )}
              {dropoffLocation && (
                <AdvancedMarker position={dropoffLocation} title={dropoffLabel}>
                  <Pin background="#15803D" borderColor="#14532D" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              )}
              <RouteOverlay
                origin={routeOrigin}
                destination={routeDestination}
                onRouteComputed={onRouteComputed}
              />
            </GoogleMap>
          </APIProvider>
        ) : provider === 'apple' && appleToken ? (
          <div ref={appleContainerRef} className="w-full h-full" />
        ) : (
          <div ref={leafletContainerRef} className="w-full h-full z-0" />
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-xl bg-white/95 dark:bg-[#171426]/95 border border-[#E8E5F3] dark:border-[#2A2442] px-3 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-700" /> Driver
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> Pickup
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" /> Dropoff
          </span>
        </div>
      </div>
    </div>
  );
};
