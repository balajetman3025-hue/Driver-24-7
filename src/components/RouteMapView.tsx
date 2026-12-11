import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, MapPin } from 'lucide-react';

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

function serializePoint(pt: LatLngPoint | null): string {
  if (!pt) return '';
  return `${pt.lat.toFixed(6)},${pt.lng.toFixed(6)}`;
}

const RouteOverlay: React.FC<RouteOverlayProps> = ({
  origin,
  destination,
  onRouteComputed,
}) => {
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

    const request = {
      origin: originRef.current!,
      destination: destinationRef.current!,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    routesLib.Route.computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          setRouteError('No driving route returned for these coordinates.');
          return;
        }
        const primary = routes[0];
        const lines = primary.createPolylines();
        lines.forEach((line) => {
          line.setOptions({
            strokeColor: '#6D28D9',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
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
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setRouteError('Unable to compute live route.');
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
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

  if (!apiKey) {
    return (
      <div
        className={`${heightClass} rounded-2xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F1EFF9] dark:bg-[#141122] flex flex-col items-center justify-center p-6 text-center`}
      >
        <AlertTriangle className="h-8 w-8 text-orange-600 mb-2" />
        <p className="text-sm font-bold text-slate-900 dark:text-white">
          Google Maps API Key Not Configured
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-md">
          Set <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> in your environment to render interactive maps, Advanced Markers, and Routes API polylines.
        </p>
      </div>
    );
  }

  const center: LatLngPoint =
    driverLocation ??
    pickupLocation ??
    dropoffLocation ?? { lat: 12.9716, lng: 77.5946 };

  const routeOrigin = driverLocation ?? pickupLocation ?? null;
  const routeDestination = dropoffLocation ?? pickupLocation ?? null;

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E8E5F3] dark:border-[#2A2442]`}>
      <APIProvider apiKey={apiKey} language="en" region="IN">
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

      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-white/95 dark:bg-[#171426]/95 border border-[#E8E5F3] dark:border-[#2A2442] px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-sm pointer-events-none">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3 text-purple-700" /> Driver
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3 text-orange-600" /> Store
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3 text-emerald-700" /> Customer
        </span>
      </div>
    </div>
  );
};
