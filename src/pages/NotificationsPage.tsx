import React from 'react';
import { Bell, CheckCheck, BellRing } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    browserPushEnabled,
    enableBrowserPush,
  } = useDriverData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time alerts for new requests, owner updates, payouts, and verification status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void enableBrowserPush()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] px-3.5 text-xs font-semibold cursor-pointer"
          >
            <BellRing className="h-3.5 w-3.5 text-purple-700" />
            <span>{browserPushEnabled ? 'Push Alerts Enabled' : 'Enable Push Alerts'}</span>
          </button>

          {notifications.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 px-3.5 text-xs font-semibold text-white cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-12 text-center">
          <Bell className="h-9 w-9 text-slate-400 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            All caught up
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Incoming dispatch requests, payouts, and owner messages will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E8E5F3] dark:divide-[#2A2442] rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 ${
                n.is_read ? '' : 'bg-purple-50/60 dark:bg-purple-950/30'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-purple-700 dark:text-purple-300 capitalize">
                  {n.category.replace(/_/g, ' ')} · {new Date(n.created_at).toLocaleString()}
                </p>
                <h2 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{n.title}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => void markNotificationRead(n.id)}
                  className="min-h-[36px] rounded-lg border border-[#E8E5F3] dark:border-[#2A2442] px-3 text-xs font-medium hover:bg-white dark:hover:bg-[#1E1933] shrink-0 cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
