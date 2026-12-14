import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Navigation,
  MapPin,
  CheckCircle2,
  PackageCheck,
  Truck,
  ExternalLink,
  XCircle,
  Clock,
} from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { RouteMapView } from '../components/RouteMapView';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const ActiveDeliveryPage: React.FC = () => {
  const {
    activeAssignment,
    assignmentEvents,
    currentLocation,
    transitionActiveOrder,
  } = useDriverData();
  const { showToast } = useToast();

  const [pendingAction, setPendingAction] = useState<{
    nextStatus: 'arrived_at_store' | 'picked_up' | 'in_transit' | 'delivered' | 'cancelled';
    title: string;
    description: string;
    variant: 'primary' | 'danger';
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!activeAssignment) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-12 text-center">
        <Truck className="h-10 w-10 text-slate-400 mx-auto" />
        <h1 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">
          No Active Delivery
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Accept an order from Available Deliveries to begin turn-by-turn fulfillment.
        </p>
        <Link
          to="/orders"
          className="mt-5 min-h-[44px] inline-flex items-center rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-xs font-semibold text-white"
        >
          Browse Available Orders
        </Link>
      </div>
    );
  }

  const openGoogleMapsNav = (address: string, lat?: number | null, lng?: number | null) => {
    const dest = lat != null && lng != null ? `${lat},${lng}` : encodeURIComponent(address);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openAppleMapsNav = (address: string, lat?: number | null, lng?: number | null) => {
    const dest = lat != null && lng != null ? `${lat},${lng}` : encodeURIComponent(address);
    const url = `https://maps.apple.com/?daddr=${dest}&dirflg=d`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const executeTransition = async () => {
    if (!pendingAction) return;
    setSubmitting(true);
    try {
      await transitionActiveOrder(pendingAction.nextStatus);
      setPendingAction(null);
    } catch (err) {
      showToast('Transition Error', err instanceof Error ? err.message : 'Unable to update status.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const status = activeAssignment.status;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-purple-700 dark:text-purple-300">
              Assignment #{activeAssignment.id.slice(0, 8)} · Order #{activeAssignment.order_id.slice(0, 8)}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {activeAssignment.pickup_store_name} → {activeAssignment.customer_name}
            </h1>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Delivery Payout</p>
            <p className="font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400">
              ₹{Number(activeAssignment.delivery_fee).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Step Progression */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { key: 'assigned', label: '1. Assigned' },
            { key: 'arrived_at_store', label: '2. At Store' },
            { key: 'picked_up', label: '3. Picked Up' },
            { key: 'in_transit', label: '4. Delivering' },
          ].map((step) => {
            const order = ['assigned', 'arrived_at_store', 'picked_up', 'in_transit', 'delivered'];
            const currentIdx = order.indexOf(status);
            const stepIdx = order.indexOf(step.key);
            const reached = currentIdx >= stepIdx;
            return (
              <div
                key={step.key}
                className={`rounded-xl border px-3 py-2.5 font-semibold ${
                  reached
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-100'
                    : 'border-[#E8E5F3] dark:border-[#2A2442] text-slate-400'
                }`}
              >
                {step.label}
              </div>
            );
          })}
        </div>

        {/* Addresses & Navigation Buttons */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Pickup Location
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {activeAssignment.pickup_store_name}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {activeAssignment.pickup_address}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  openAppleMapsNav(
                    activeAssignment.pickup_address,
                    activeAssignment.pickup_lat,
                    activeAssignment.pickup_lng
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer px-2"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Apple Maps</span>
                <ExternalLink className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  openGoogleMapsNav(
                    activeAssignment.pickup_address,
                    activeAssignment.pickup_lat,
                    activeAssignment.pickup_lng
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer px-2"
              >
                <Navigation className="h-3.5 w-3.5 text-orange-600" />
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Customer Drop Location
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {activeAssignment.customer_name}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {activeAssignment.delivery_address}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  openAppleMapsNav(
                    activeAssignment.delivery_address,
                    activeAssignment.delivery_lat,
                    activeAssignment.delivery_lng
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer px-2"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Apple Maps</span>
                <ExternalLink className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  openGoogleMapsNav(
                    activeAssignment.delivery_address,
                    activeAssignment.delivery_lat,
                    activeAssignment.delivery_lng
                  )
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer px-2"
              >
                <Navigation className="h-3.5 w-3.5 text-emerald-700" />
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[#E8E5F3] dark:border-[#2A2442]">
          <div className="flex flex-wrap items-center gap-3">
            {status === 'assigned' && (
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    nextStatus: 'arrived_at_store',
                    title: 'Confirm Store Arrival',
                    description: 'Mark yourself as arrived at the pickup store? The store owner will be notified.',
                    variant: 'primary',
                  })
                }
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-6 text-sm font-semibold text-white cursor-pointer"
              >
                <MapPin className="h-4 w-4" />
                <span>Arrived at Store</span>
              </button>
            )}

            {status === 'arrived_at_store' && (
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    nextStatus: 'picked_up',
                    title: 'Confirm Package Pickup',
                    description: 'Verify order items and confirm you have collected the package from the store.',
                    variant: 'primary',
                  })
                }
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-6 text-sm font-semibold text-white cursor-pointer"
              >
                <PackageCheck className="h-4 w-4" />
                <span>Picked Up Order</span>
              </button>
            )}

            {status === 'picked_up' && (
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    nextStatus: 'in_transit',
                    title: 'Start Customer Delivery',
                    description: 'Start trip to customer? The customer portal will display live delivery progress.',
                    variant: 'primary',
                  })
                }
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-6 text-sm font-semibold text-white cursor-pointer"
              >
                <Truck className="h-4 w-4" />
                <span>Start Delivery</span>
              </button>
            )}

            {(status === 'in_transit' || status === 'picked_up') && (
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    nextStatus: 'delivered',
                    title: 'Complete Delivery',
                    description: 'Confirm the order has been handed to the customer. Your earnings will settle immediately.',
                    variant: 'primary',
                  })
                }
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-6 text-sm font-semibold text-white cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark Delivered</span>
              </button>
            )}
          </div>

          {(status === 'assigned' || status === 'arrived_at_store') && (
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  nextStatus: 'cancelled',
                  title: 'Cancel Delivery Assignment?',
                  description: 'Cancelling after acceptance affects your completion metrics. Are you sure?',
                  variant: 'danger',
                })
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 px-4 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              <span>Cancel Assignment</span>
            </button>
          )}
        </div>
      </div>

      {/* Embedded Live Google Map */}
      <RouteMapView
        driverLocation={
          currentLocation
            ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
            : null
        }
        pickupLocation={
          activeAssignment.pickup_lat != null && activeAssignment.pickup_lng != null
            ? { lat: activeAssignment.pickup_lat, lng: activeAssignment.pickup_lng }
            : null
        }
        pickupLabel={activeAssignment.pickup_store_name}
        dropoffLocation={
          activeAssignment.delivery_lat != null && activeAssignment.delivery_lng != null
            ? { lat: activeAssignment.delivery_lat, lng: activeAssignment.delivery_lng }
            : null
        }
        dropoffLabel={activeAssignment.customer_name}
      />

      {/* Delivery Audit Log */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Delivery Audit Log
        </h2>
        {assignmentEvents.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Status events recorded by server-side validation appear here.
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {assignmentEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-4 text-xs border-b border-[#E8E5F3] dark:border-[#2A2442] pb-2 last:border-0"
              >
                <div>
                  <span className="font-semibold capitalize text-slate-900 dark:text-white">
                    {ev.new_status.replace(/_/g, ' ')}
                  </span>
                  {ev.notes && (
                    <span className="text-slate-500 dark:text-slate-400"> · {ev.notes}</span>
                  )}
                </div>
                <span className="font-mono text-slate-500 inline-flex items-center gap-1 shrink-0">
                  <Clock className="h-3 w-3" />
                  {new Date(ev.created_at).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? ''}
        description={pendingAction?.description ?? ''}
        confirmLabel="Confirm"
        variant={pendingAction?.variant ?? 'primary'}
        loading={submitting}
        onConfirm={() => void executeTransition()}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};
