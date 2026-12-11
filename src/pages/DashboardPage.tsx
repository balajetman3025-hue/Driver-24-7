import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Power,
  PauseCircle,
  Moon,
  Clock,
  ArrowRight,
  Package,
  Navigation,
  Star,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { StatusIndicator } from '../components/StatusIndicator';
import type { PreferredHourWindow } from '../types/driver';

export const DashboardPage: React.FC = () => {
  const { configured, user, profile } = useAuth();
  const {
    loadingData,
    availability,
    availableOrders,
    activeAssignment,
    deliveryHistory,
    earnings,
    setAvailabilityMode,
    saveShiftPreferences,
    gpsTrackingActive,
  } = useDriverData();
  const { showToast } = useToast();

  const [savingShift, setSavingShift] = useState(false);
  const [autoAvail, setAutoAvail] = useState<boolean>(
    availability?.auto_availability_enabled ?? false
  );
  const [hours, setHours] = useState<PreferredHourWindow[]>(
    availability?.preferred_hours ?? []
  );

  React.useEffect(() => {
    if (availability) {
      setAutoAvail(availability.auto_availability_enabled);
      setHours(availability.preferred_hours);
    }
  }, [availability]);

  const metrics = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let todayTotal = 0;
    let weekTotal = 0;
    let monthTotal = 0;

    earnings.forEach((e) => {
      const dt = new Date(e.earned_at);
      const amt = Number(e.total_amount || 0);
      if (dt >= startOfDay) todayTotal += amt;
      if (dt >= startOfWeek) weekTotal += amt;
      if (dt >= startOfMonth) monthTotal += amt;
    });

    const completedList = deliveryHistory.filter((d) => d.status === 'delivered');
    let totalMinutes = 0;
    let timedCount = 0;
    completedList.forEach((d) => {
      if (d.accepted_at && d.delivered_at) {
        const mins =
          (new Date(d.delivered_at).getTime() - new Date(d.accepted_at).getTime()) / 60000;
        if (mins > 0 && mins < 300) {
          totalMinutes += mins;
          timedCount += 1;
        }
      }
    });

    const avgTime = timedCount > 0 ? Math.round(totalMinutes / timedCount) : 0;

    return {
      todayTotal,
      weekTotal,
      monthTotal,
      completedCount: completedList.length,
      pendingCount: (activeAssignment ? 1 : 0) + availableOrders.length,
      avgDeliveryMinutes: avgTime,
      rating: profile?.rating_avg ?? 5.0,
    };
  }, [activeAssignment, availableOrders.length, deliveryHistory, earnings, profile?.rating_avg]);

  const handleModeChange = async (mode: 'online' | 'offline' | 'break' | 'night_shift') => {
    try {
      await setAvailabilityMode(mode);
      showToast('Availability Updated', `Shift status set to ${mode.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast('Cannot Change Status', err instanceof Error ? err.message : 'Action blocked.', 'warning');
    }
  };

  const handleSaveSchedule = async () => {
    setSavingShift(true);
    try {
      await saveShiftPreferences(autoAvail, hours);
      showToast('Shift Schedule Saved', 'Preferred 24/7 working hours updated.', 'success');
    } catch (err) {
      showToast('Save Failed', err instanceof Error ? err.message : 'Could not save preferences.', 'error');
    } finally {
      setSavingShift(false);
    }
  };

  if (!configured) {
    return (
      <div className="space-y-6">
        <SupabaseSetupCard />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign in to access your Driver Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Live earnings, real-time order dispatch, and shift management require an authenticated Zaplocal driver session.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/login"
            className="min-h-[44px] inline-flex items-center rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-sm font-semibold text-white"
          >
            Partner Login
          </Link>
          <Link
            to="/register"
            className="min-h-[44px] inline-flex items-center rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-5 text-sm font-semibold"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  if (loadingData && !profile) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  const mode = availability?.availability_mode ?? 'offline';

  return (
    <div className="space-y-6">
      {/* Verification Guard Banner */}
      {profile && profile.account_status !== 'Approved' && (
        <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-orange-700 dark:text-orange-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-orange-900 dark:text-orange-100">
                Account Status: {profile.account_status}
              </p>
              <p className="text-xs text-orange-800 dark:text-orange-200 mt-0.5">
                Upload your driving licence, vehicle RC, and government ID to complete admin activation before going online.
              </p>
            </div>
          </div>
          <Link
            to="/verification"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-orange-700 hover:bg-orange-800 px-4 text-xs font-semibold text-white"
          >
            <span>Complete Verification</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 24/7 Availability & Shift Controls */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              24/7 Shift Control
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <StatusIndicator
                label={
                  mode === 'night_shift'
                    ? 'Night Shift Active'
                    : mode === 'online'
                      ? 'Online & Dispatching'
                      : mode === 'break'
                        ? 'Break Mode'
                        : 'Offline'
                }
                tone={
                  mode === 'online' || mode === 'night_shift'
                    ? 'success'
                    : mode === 'break'
                      ? 'warning'
                      : 'neutral'
                }
                icon={
                  mode === 'night_shift'
                    ? 'moon'
                    : mode === 'online'
                      ? 'check'
                      : mode === 'break'
                        ? 'pause'
                        : 'offline'
                }
              />
              <span aria-hidden="true">·</span>
              <span>GPS: {gpsTrackingActive ? 'Active (Shift Only)' : 'Paused'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleModeChange('online')}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'online'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-[#E8E5F3] dark:border-[#2A2442] hover:bg-slate-50 dark:hover:bg-[#221D38]'
              }`}
            >
              <Power className="h-4 w-4" />
              <span>Day Online</span>
            </button>
            <button
              type="button"
              onClick={() => void handleModeChange('night_shift')}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'night_shift'
                  ? 'bg-purple-700 text-white'
                  : 'border border-[#E8E5F3] dark:border-[#2A2442] hover:bg-slate-50 dark:hover:bg-[#221D38]'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>Night Shift</span>
            </button>
            <button
              type="button"
              onClick={() => void handleModeChange('break')}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'break'
                  ? 'bg-orange-600 text-white'
                  : 'border border-[#E8E5F3] dark:border-[#2A2442] hover:bg-slate-50 dark:hover:bg-[#221D38]'
              }`}
            >
              <PauseCircle className="h-4 w-4" />
              <span>Break Mode</span>
            </button>
            <button
              type="button"
              onClick={() => void handleModeChange('offline')}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'offline'
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'border border-[#E8E5F3] dark:border-[#2A2442] hover:bg-slate-50 dark:hover:bg-[#221D38]'
              }`}
            >
              <span>Go Offline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Earnings</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            ₹{metrics.todayTotal.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Weekly ₹{metrics.weekTotal.toFixed(0)} · Monthly ₹{metrics.monthTotal.toFixed(0)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Deliveries</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Completed · {metrics.pendingCount} pending queue
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Delivery Time</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.avgDeliveryMinutes > 0 ? `${metrics.avgDeliveryMinutes} min` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Calculated from verified drops
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Customer Rating</p>
          <p className="mt-1.5 font-mono-num text-2xl font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <span>{Number(metrics.rating).toFixed(2)}</span>
            <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {profile?.vehicle_type || 'Vehicle'} · {profile?.city || 'City'}
          </p>
        </div>
      </div>

      {/* Active Delivery & Available Queue Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          {activeAssignment ? (
            <div className="rounded-2xl bg-white dark:bg-[#171426] border border-purple-300 dark:border-purple-800 p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-300">
                  <Navigation className="h-4 w-4" /> Active Delivery In Progress
                </span>
                <span className="font-mono text-xs text-slate-500">
                  #{activeAssignment.order_id.slice(0, 8)}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                {activeAssignment.pickup_store_name} → {activeAssignment.customer_name}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Drop: {activeAssignment.delivery_address}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E8E5F3] dark:border-[#2A2442]">
                <span className="text-xs font-semibold capitalize text-emerald-700 dark:text-emerald-400">
                  Status: {activeAssignment.status.replace(/_/g, ' ')}
                </span>
                <Link
                  to="/active-delivery"
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-xs font-semibold text-white"
                >
                  <span>Resume Delivery</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Available Order Queue
                </h2>
                <Link to="/orders" className="text-xs font-semibold text-purple-700 dark:text-purple-300 hover:underline">
                  View all ({availableOrders.length})
                </Link>
              </div>
              {availableOrders.length === 0 ? (
                <div className="mt-6 py-8 text-center">
                  <Package className="h-8 w-8 text-slate-400 mx-auto" />
                  <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    No ready orders waiting right now
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    When a Zaplocal store confirms order preparation, it appears here automatically via Supabase Realtime.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {availableOrders.slice(0, 3).map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {order.pickup_store_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {order.delivery_address} · {order.distance_km} km · ~{order.estimated_minutes} min
                        </p>
                      </div>
                      <Link
                        to="/orders"
                        className="min-h-[40px] inline-flex items-center rounded-xl bg-purple-700 px-3.5 text-xs font-semibold text-white shrink-0"
                      >
                        Review ₹{Number(order.delivery_fee).toFixed(0)}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Flexible Working Hours Planner */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-700 dark:text-purple-300" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Preferred Working Hours
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={autoAvail}
                onChange={(e) => setAutoAvail(e.target.checked)}
                className="accent-purple-700 h-4 w-4"
              />
              <span>Auto-status</span>
            </label>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Choose your preferred shifts. You are never forced to stay online continuously.
          </p>

          <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-1">
            {hours.map((slot, idx) => (
              <div
                key={slot.day}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 py-2 text-xs"
              >
                <label className="flex items-center gap-2 font-semibold w-16 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...slot, enabled: e.target.checked };
                      setHours(next);
                    }}
                    className="accent-purple-700"
                  />
                  <span>{slot.day}</span>
                </label>
                <div className="flex items-center gap-1.5 font-mono">
                  <input
                    type="time"
                    value={slot.start}
                    disabled={!slot.enabled}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...slot, start: e.target.value };
                      setHours(next);
                    }}
                    className="rounded border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] px-1.5 py-1 disabled:opacity-40"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={slot.end}
                    disabled={!slot.enabled}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...slot, end: e.target.value };
                      setHours(next);
                    }}
                    className="rounded border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] px-1.5 py-1 disabled:opacity-40"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleSaveSchedule()}
            disabled={savingShift}
            className="mt-4 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{savingShift ? 'Saving...' : 'Save Shift Preferences'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
