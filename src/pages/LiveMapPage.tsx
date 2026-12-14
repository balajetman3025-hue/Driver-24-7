import React, { useState } from 'react';
import { LocateFixed, ShieldCheck, PowerOff, Navigation } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';
import { RouteMapView } from '../components/RouteMapView';

export const LiveMapPage: React.FC = () => {
  const {
    activeAssignment,
    currentLocation,
    gpsTrackingActive,
    gpsPermissionState,
    gpsError,
    startGpsTracking,
    stopGpsTracking,
  } = useDriverData();

  const [routeSummary, setRouteSummary] = useState<{ distanceKm: number; durationMin: number } | null>(null);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Live GPS Tracking &amp; Route Map
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Location updates run only when you grant permission and are actively working. Browser PWAs do not guarantee background GPS when locked or closed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!gpsTrackingActive ? (
            <button
              type="button"
              onClick={startGpsTracking}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-4 text-xs font-semibold text-white cursor-pointer"
            >
              <LocateFixed className="h-4 w-4" />
              <span>Enable Live GPS</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopGpsTracking}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer"
            >
              <PowerOff className="h-4 w-4 text-orange-600" />
              <span>Pause GPS</span>
            </button>
          )}
        </div>
      </div>

      {gpsError && (
        <div className="rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900 p-3.5 text-xs text-orange-800 dark:text-orange-200">
          {gpsError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Driver Coordinates</p>
          <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
            {currentLocation
              ? `${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`
              : 'Waiting for GPS fix'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Permission: {gpsPermissionState}</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Route Estimate</p>
          <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white">
            {routeSummary
              ? `${routeSummary.distanceKm} km · ~${routeSummary.durationMin} min`
              : activeAssignment
                ? `${activeAssignment.distance_km} km · ~${activeAssignment.estimated_minutes} min`
                : 'No active route'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Computed via Live Road Routing</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Privacy Guard</p>
            <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Auto-stops when offline
            </p>
          </div>
          {activeAssignment && (
            <div className="flex items-center gap-1.5">
              <a
                href={`https://maps.apple.com/?daddr=${
                  activeAssignment.delivery_lat != null && activeAssignment.delivery_lng != null
                    ? `${activeAssignment.delivery_lat},${activeAssignment.delivery_lng}`
                    : encodeURIComponent(activeAssignment.delivery_address)
                }&dirflg=d`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 text-xs font-semibold text-white"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Apple Maps</span>
              </a>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${
                  activeAssignment.delivery_lat != null && activeAssignment.delivery_lng != null
                    ? `${activeAssignment.delivery_lat},${activeAssignment.delivery_lng}`
                    : encodeURIComponent(activeAssignment.delivery_address)
                }`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 px-3 text-xs font-semibold text-white"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Google</span>
              </a>
            </div>
          )}
        </div>
      </div>

      <RouteMapView
        heightClass="h-[460px]"
        driverLocation={
          currentLocation
            ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
            : null
        }
        pickupLocation={
          activeAssignment?.pickup_lat != null && activeAssignment?.pickup_lng != null
            ? { lat: activeAssignment.pickup_lat, lng: activeAssignment.pickup_lng }
            : null
        }
        pickupLabel={activeAssignment?.pickup_store_name}
        dropoffLocation={
          activeAssignment?.delivery_lat != null && activeAssignment?.delivery_lng != null
            ? { lat: activeAssignment.delivery_lat, lng: activeAssignment.delivery_lng }
            : null
        }
        dropoffLabel={activeAssignment?.customer_name}
        onRouteComputed={setRouteSummary}
      />
    </div>
  );
};
