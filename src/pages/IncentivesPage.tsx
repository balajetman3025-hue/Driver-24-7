import React from 'react';
import { Sparkles, Moon, TrendingUp, Target } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';

export const IncentivesPage: React.FC = () => {
  const { incentiveRules, deliveryHistory } = useDriverData();

  const completedCount = deliveryHistory.filter((d) => d.status === 'delivered').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Incentives &amp; Commission Rules
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Live shift incentives, night delivery bonuses, and distance multipliers configured in Zaplocal.
        </p>
      </div>

      {incentiveRules.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-10 text-center">
          <Sparkles className="h-9 w-9 text-purple-600 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            No active incentive rules loaded yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Run the Supabase migration script to seed configurable night bonus and milestone rules, or sign in to view live rules.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {incentiveRules.map((rule) => {
            const Icon =
              rule.rule_type === 'night_bonus'
                ? Moon
                : rule.rule_type === 'milestone_challenge'
                  ? Target
                  : TrendingUp;

            const target = rule.min_deliveries ?? 0;
            const pct = target > 0 ? Math.min(100, Math.round((completedCount / target) * 100)) : 0;

            return (
              <div
                key={rule.id}
                className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {rule.rule_name}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {rule.description}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      +₹{Number(rule.amount).toFixed(0)}
                    </p>
                    {Number(rule.multiplier) > 1 && (
                      <p className="font-mono-num text-xs text-purple-700 dark:text-purple-300">
                        {rule.multiplier}x rate
                      </p>
                    )}
                  </div>
                </div>

                {target > 0 && (
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-500">Milestone progress</span>
                      <span className="font-mono-num font-semibold">
                        {Math.min(completedCount, target)} / {target} deliveries
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#2A2442] overflow-hidden">
                      <div
                        className="h-full bg-purple-700 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {rule.start_hour !== null && rule.end_hour !== null && (
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Active Window: {String(rule.start_hour).padStart(2, '0')}:00 –{' '}
                    {String(rule.end_hour).padStart(2, '0')}:00
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
