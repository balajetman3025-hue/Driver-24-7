import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Navigation,
  Map as MapIcon,
  History,
  Wallet,
  Sparkles,
  BarChart3,
  Bell,
  LifeBuoy,
  ShieldAlert,
  FileCheck2,
  User,
  Settings,
  Moon,
  Sun,
  Power,
  PauseCircle,
  LogOut,
  Zap,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { PWAInstallButton } from './PWAInstallButton';
import { StatusIndicator } from './StatusIndicator';
import { CUSTOMER_PORTAL_URL, OWNER_PORTAL_URL } from '../lib/api';

const SIDEBAR_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/orders', label: 'Available Orders', icon: Package },
  { to: '/active-delivery', label: 'Active Delivery', icon: Navigation },
  { to: '/map', label: 'Live Map', icon: MapIcon },
  { to: '/history', label: 'Delivery History', icon: History },
  { to: '/earnings', label: 'Earnings', icon: Wallet },
  { to: '/incentives', label: 'Incentives', icon: Sparkles },
  { to: '/performance', label: 'Performance', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/support', label: 'Support Center', icon: LifeBuoy },
  { to: '/sos', label: 'Emergency SOS', icon: ShieldAlert },
  { to: '/verification', label: 'Verification', icon: FileCheck2 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/earnings', label: 'Earnings', icon: Wallet },
  { to: '/support', label: 'Support', icon: LifeBuoy },
  { to: '/profile', label: 'Profile', icon: User },
];

export const DashboardLayout: React.FC = () => {
  const { user, profile, signOut } = useAuth();
  const {
    availability,
    setAvailabilityMode,
    nightMode,
    toggleNightMode,
    unreadNotificationCount,
    activeAssignment,
  } = useDriverData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isOnline = availability?.is_online ?? false;
  const mode = availability?.availability_mode ?? 'offline';

  const handleToggleOnline = async () => {
    try {
      const next = isOnline ? 'offline' : nightMode ? 'night_shift' : 'online';
      await setAvailabilityMode(next);
      showToast(
        isOnline ? 'You are now Offline' : 'You are Online',
        isOnline ? 'Live GPS tracking stopped.' : 'Ready to accept 24/7 delivery offers.',
        isOnline ? 'info' : 'success'
      );
    } catch (err) {
      showToast('Status Change Blocked', err instanceof Error ? err.message : 'Unable to switch status.', 'warning');
    }
  };

  const handleBreakToggle = async () => {
    try {
      const next = mode === 'break' ? 'online' : 'break';
      await setAvailabilityMode(next);
      showToast(
        next === 'break' ? 'Break Mode Active' : 'Resumed Active Shift',
        next === 'break' ? 'New order offers paused while you rest.' : 'Back online for deliveries.',
        'info'
      );
    } catch (err) {
      showToast('Action Unavailable', err instanceof Error ? err.message : 'Could not update shift mode.', 'warning');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const verificationTone =
    profile?.account_status === 'Approved'
      ? 'success'
      : profile?.account_status === 'Rejected' || profile?.account_status === 'Suspended'
        ? 'danger'
        : 'warning';

  const verificationIcon =
    profile?.account_status === 'Approved'
      ? 'check'
      : profile?.account_status === 'Rejected' || profile?.account_status === 'Suspended'
        ? 'x'
        : 'clock';

  return (
    <div className="min-h-screen bg-[#F7F6FB] dark:bg-[#0D0B16] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#141122] border-r border-[#E8E5F3] dark:border-[#2A2442] z-30">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-[#E8E5F3] dark:border-[#2A2442]">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-700 text-white">
            <Zap className="h-5 w-5" />
          </div>
          <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            CAFE 24/7 DRIVER
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {SIDEBAR_NAV.map((item) => {
            const Icon = item.icon;
            const isSOS = item.to === '/sos';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? isSOS
                        ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 font-semibold'
                        : 'bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 font-semibold'
                      : isSOS
                        ? 'text-red-600 dark:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-[#1E1933]'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.to === '/notifications' && unreadNotificationCount > 0 && (
                  <span className="font-mono-num text-xs font-bold text-purple-700 dark:text-purple-300">
                    {unreadNotificationCount}
                  </span>
                )}
                {item.to === '/active-delivery' && activeAssignment && (
                  <span className="font-mono-num text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Live
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E8E5F3] dark:border-[#2A2442] space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <a
              href={CUSTOMER_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-purple-700 dark:hover:text-purple-300"
            >
              <span>Customer App</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={OWNER_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-purple-700 dark:hover:text-purple-300"
            >
              <span>Owner App</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E1933] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[260px] flex flex-col min-w-0">
        {/* Top Bar (Compact 56px-64px) */}
        <header className="sticky top-0 z-20 h-14 md:h-16 bg-white/95 dark:bg-[#141122]/95 backdrop-blur-md border-b border-[#E8E5F3] dark:border-[#2A2442] px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={profile?.avatar_url || '/src/assets/images/driver_avatar_sample_1796996813006.jpg'}
              alt={profile?.full_name || 'Driver Avatar'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-[#E8E5F3] dark:border-[#2A2442] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Welcome, {profile?.full_name?.split(' ')[0] || 'Driver'}!
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <StatusIndicator
                  label={profile?.account_status || (user ? 'Profile Incomplete' : 'Not Signed In')}
                  tone={verificationTone}
                  icon={verificationIcon}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>

            {user && (
              <>
                <button
                  type="button"
                  onClick={() => void handleBreakToggle()}
                  title="Toggle Break Mode"
                  className={`hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'break'
                      ? 'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-200'
                      : 'border-[#E8E5F3] dark:border-[#2A2442] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E1933]'
                  }`}
                >
                  <PauseCircle className="h-3.5 w-3.5" />
                  <span>{mode === 'break' ? 'On Break' : 'Break'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleOnline()}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isOnline
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-purple-700 hover:bg-purple-800 text-white'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{isOnline ? 'Online' : 'Go Online'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => toggleNightMode()}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1E1933] cursor-pointer"
              aria-label="Toggle Night Delivery Mode"
              title="Toggle Night Delivery Mode"
            >
              {nightMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <NavLink
              to="/notifications"
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1E1933]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-purple-700 px-1 text-[10px] font-bold text-white font-mono-num">
                  {unreadNotificationCount}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 py-5 md:px-6 md:py-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 Tabs: Home, Orders, Earnings, Support, Profile) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-16 py-1 pb-safe bg-white/95 dark:bg-[#141122]/95 backdrop-blur-md border-t border-[#E8E5F3] dark:border-[#2A2442] grid grid-cols-5 items-center"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-purple-700 dark:text-purple-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 tracking-tight">{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
