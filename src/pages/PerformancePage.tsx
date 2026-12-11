import React, { useMemo } from 'react';
import { Award, Star, Clock, CheckCircle2, Moon, Zap, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';

export const PerformancePage: React.FC = () => {
  const { profile } = useAuth();
  const { deliveryHistory } = useDriverData();

  const stats = useMemo(() => {
    const delivered = deliveryHistory.filter((d) => d.status === 'delivered');
    const cancelled = deliveryHistory.filter((d) => d.status === 'cancelled');
    const rejected = deliveryHistory.filter((d) => d.status === 'rejected');
    const totalOffers = delivered.length + cancelled.length + rejected.length;

    const acceptanceRate =
      totalOffers > 0 ? Math.round(((delivered.length + cancelled.length) / totalOffers) * 100) : 100;
    const cancellationRate =
      delivered.length + cancelled.length > 0
        ? Math.round((cancelled.length / (delivered.length + cancelled.length)) * 100)
        : 0;

    let totalTime = 0;
    let timedCount = 0;
    let onTimeCount = 0;
    let nightCount = 0;

    delivered.forEach((d) => {
      if (d.accepted_at && d.delivered_at) {
        const mins = (new Date(d.delivered_at).getTime() - new Date(d.accepted_at).getTime()) / 60000;
        if (mins > 0 && mins < 300) {
          totalTime += mins;
          timedCount += 1;
          if (mins <= (d.estimated_minutes || 35) + 5) onTimeCount += 1;
        }
        const hr = new Date(d.delivered_at).getHours();
        if (hr >= 22 || hr < 6) nightCount += 1;
      }
    });

    const avgTime = timedCount > 0 ? Math.round(totalTime / timedCount) : 0;
    const onTimePct = timedCount > 0 ? Math.round((onTimeCount / timedCount) * 100) : 100;

    // Weekly 7-day bars
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekCounts = Array(7).fill(0) as number[];
    delivered.forEach((d) => {
      const idx = new Date(d.delivered_at || d.created_at).getDay();
      weekCounts[idx] += 1;
    });

    return {
      completed: delivered.length,
      acceptanceRate,
      cancellationRate,
      avgTime,
      onTimePct,
      nightCount,
      rating: profile?.rating_avg ?? 5.0,
      weeklyBars: days.map((label, i) => ({ label, count: weekCounts[i] })),
    };
  }, [deliveryHistory, profile?.rating_avg]);

  const maxBar = Math.max(1, ...stats.weeklyBars.map((b) => b.count));

  const badges = [
    {
      name: 'First Delivery',
      description: 'Completed your inaugural Zaplocal delivery.',
      unlocked: stats.completed >= 1,
      icon: CheckCircle2,
    },
    {
      name: '50 Deliveries',
      description: 'Reached 50 verified customer drops.',
      unlocked: stats.completed >= 50,
      icon: Award,
    },
    {
      name: '100 Deliveries',
      description: 'Century milestone across the Zaplocal network.',
      unlocked: stats.completed >= 100,
      icon: Trophy,
    },
    {
      name: 'Night Owl',
      description: 'Completed 5+ deliveries during 10 PM – 6 AM shifts.',
      unlocked: stats.nightCount >= 5,
      icon: Moon,
    },
    {
      name: 'Speed Champion',
      description: 'Average delivery time under 25 minutes.',
      unlocked: stats.completed >= 5 && stats.avgTime > 0 && stats.avgTime <= 25,
      icon: Zap,
    },
    {
      name: 'Top Performer',
      description: 'Maintained 4.8+ rating and 95%+ on-time rate.',
      unlocked: stats.completed >= 10 && Number(stats.rating) >= 4.8 && stats.onTimePct >= 95,
      icon: Star,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Driver Performance
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Real-time fulfillment metrics, reliability percentages, and earned achievement badges.
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">Completed</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{stats.completed}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">Acceptance</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{stats.acceptanceRate}%</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">Cancellation</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{stats.cancellationRate}%</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">Avg Time</p>
          <p className="mt-1 font-mono-num text-xl font-bold">
            {stats.avgTime > 0 ? `${stats.avgTime}m` : '—'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">Customer Rating</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{Number(stats.rating).toFixed(2)}</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-4">
          <p className="text-xs text-slate-500">On-Time Rate</p>
          <p className="mt-1 font-mono-num text-xl font-bold">{stats.onTimePct}%</p>
        </div>
      </div>

      {/* Weekly Performance Bar Chart */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Weekly Delivery Volume
          </h2>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> By day of week
          </span>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
          {stats.weeklyBars.map((bar) => {
            const heightPct = Math.max(8, Math.round((bar.count / maxBar) * 100));
            return (
              <div key={bar.label} className="flex flex-col items-center justify-end h-full gap-2">
                <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {bar.count}
                </span>
                <div className="w-full max-w-[44px] flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-xl bg-purple-700/85 dark:bg-purple-500/85 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500">{bar.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Achievement Badges
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.name}
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  badge.unlocked
                    ? 'border-purple-300 dark:border-purple-800 bg-purple-50/70 dark:bg-purple-950/40'
                    : 'border-[#E8E5F3] dark:border-[#2A2442] opacity-65'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    badge.unlocked
                      ? 'bg-purple-700 text-white'
                      : 'bg-slate-100 dark:bg-[#221D38] text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{badge.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {badge.description}
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                    {badge.unlocked ? 'Unlocked' : 'Locked'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
