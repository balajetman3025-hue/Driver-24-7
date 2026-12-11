import React from 'react';
import { Moon, BellRing, LocateFixed, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const {
    nightMode,
    toggleNightMode,
    browserPushEnabled,
    enableBrowserPush,
    gpsTrackingActive,
    startGpsTracking,
    stopGpsTracking,
  } = useDriverData();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Settings &amp; Ecosystem Sync
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage Night Delivery Mode, notifications, GPS privacy, PWA installation, and shared Supabase setup.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] divide-y divide-[#E8E5F3] dark:divide-[#2A2442]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Moon className="h-5 w-5 text-purple-700 dark:text-purple-300 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Night Delivery Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Low-glare dark interface tuned for late-night driving comfort.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleNightMode()}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold cursor-pointer ${
              nightMode
                ? 'bg-purple-700 text-white'
                : 'border border-[#E8E5F3] dark:border-[#2A2442]'
            }`}
          >
            {nightMode ? 'Night On' : 'Day Mode'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="h-5 w-5 text-purple-700 dark:text-purple-300 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Push Notifications</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Receive browser alerts for new incoming order offers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void enableBrowserPush()}
            className="min-h-[40px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-4 text-xs font-semibold cursor-pointer"
          >
            {browserPushEnabled ? 'Enabled' : 'Enable'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <LocateFixed className="h-5 w-5 text-purple-700 dark:text-purple-300 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Live GPS Permission</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Browser Geolocation updates only while working online.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => (gpsTrackingActive ? stopGpsTracking() : startGpsTracking())}
            className="min-h-[40px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-4 text-xs font-semibold cursor-pointer"
          >
            {gpsTrackingActive ? 'Stop GPS' : 'Start GPS'}
          </button>
        </div>

        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Mobile PWA Installation</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Install Cafe 24/7 Driver to your home screen for one-tap shift access.
            </p>
          </div>
          <PWAInstallButton variant="compact" />
        </div>
      </div>

      <SupabaseSetupCard />

      {user && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              void signOut().then(() => {
                navigate('/login');
              })
            }
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900 px-5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out of Session</span>
          </button>
        </div>
      )}
    </div>
  );
};
