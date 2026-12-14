import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Clock, MapPin, CreditCard, MessageSquare, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';
import type { DeliveryAssignment } from '../types/driver';

export const OrdersPage: React.FC = () => {
  const { configured, profile } = useAuth();
  const { availableOrders, activeAssignment, acceptOrder, rejectOrder, refreshAllData } = useDriverData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [nowTick, setNowTick] = useState(Date.now());
  const [confirmAccept, setConfirmAccept] = useState<DeliveryAssignment | null>(null);
  const [confirmReject, setConfirmReject] = useState<DeliveryAssignment | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleAccept = async () => {
    if (!confirmAccept) return;
    setProcessing(true);
    try {
      await acceptOrder(confirmAccept.id);
      setConfirmAccept(null);
      navigate('/active-delivery');
    } catch (err) {
      showToast('Order Unavailable', err instanceof Error ? err.message : 'Unable to accept order.', 'error');
      setConfirmAccept(null);
      await refreshAllData();
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!confirmReject) return;
    setProcessing(true);
    try {
      await rejectOrder(confirmReject.id, 'Driver declined offer');
      setConfirmReject(null);
      showToast('Order Skipped', 'Removed from your current offer queue.', 'info');
    } finally {
      setProcessing(false);
    }
  };

  if (!configured) {
    return <SupabaseSetupCard />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Available Deliveries
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Orders confirmed as ready by Cafe 24/7 store owners. First approved driver to accept locks the delivery atomically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAllData()}
          className="min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] px-4 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer"
        >
          Refresh Queue
        </button>
      </div>

      {activeAssignment && (
        <div className="rounded-2xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 p-4 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
            You currently have an active delivery in progress. Complete it before accepting another offer.
          </p>
          <button
            type="button"
            onClick={() => navigate('/active-delivery')}
            className="min-h-[40px] rounded-xl bg-purple-700 px-4 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            Go to Active Delivery
          </button>
        </div>
      )}

      {availableOrders.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-12 text-center">
          <Package className="h-10 w-10 text-slate-400 mx-auto" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            No Available Orders Right Now
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Stay online and keep your verification approved. Ready orders from local Zaplocal stores appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {availableOrders.map((order) => {
            const remainingSec = order.offer_expires_at
              ? Math.max(0, Math.floor((new Date(order.offer_expires_at).getTime() - nowTick) / 1000))
              : null;

            return (
              <div
                key={order.id}
                className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-purple-700 dark:text-purple-300">
                      Order #{order.order_id.slice(0, 8)}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      {remainingSec !== null && (
                        <span className="inline-flex items-center gap-1 font-mono-num text-orange-700 dark:text-orange-400 font-semibold">
                          <Clock className="h-3.5 w-3.5" /> {remainingSec}s left
                        </span>
                      )}
                      <span className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        ₹{Number(order.delivery_fee).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {order.pickup_store_name}
                  </h2>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pickup Store</p>
                        <p className="text-slate-800 dark:text-slate-200">{order.pickup_address}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Customer Delivery Address</p>
                        <p className="text-slate-800 dark:text-slate-200">{order.delivery_address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#E8E5F3] dark:border-[#2A2442] flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-mono-num">{order.distance_km} km</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">~{order.estimated_minutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <CreditCard className="h-3.5 w-3.5" /> {order.payment_method}
                    </span>
                  </div>

                  {order.special_instructions && (
                    <div className="mt-3 rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-3 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-purple-700 shrink-0 mt-0.5" />
                      <span>{order.special_instructions}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmReject(order)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>Reject Order</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(activeAssignment) || profile?.account_status !== 'Approved'}
                    onClick={() => setConfirmAccept(order)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    <span>Accept Order</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAccept)}
        title="Confirm Delivery Acceptance"
        description={
          confirmAccept
            ? `Accept order #${confirmAccept.order_id.slice(0, 8)} from ${confirmAccept.pickup_store_name} (${confirmAccept.distance_km} km · ₹${Number(confirmAccept.delivery_fee).toFixed(2)})? Once locked, you are responsible for pickup and drop.`
            : ''
        }
        confirmLabel="Accept & Lock Order"
        loading={processing}
        onConfirm={() => void handleAccept()}
        onCancel={() => setConfirmAccept(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmReject)}
        title="Decline Delivery Offer?"
        description="This order offer will be passed to other nearby online Zaplocal partners."
        confirmLabel="Decline Offer"
        variant="warning"
        loading={processing}
        onConfirm={() => void handleReject()}
        onCancel={() => setConfirmReject(null)}
      />
    </div>
  );
};
