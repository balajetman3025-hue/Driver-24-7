import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  PauseCircle,
  Moon,
  PowerOff,
} from 'lucide-react';

type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'purple';

interface StatusIndicatorProps {
  label: string;
  tone?: StatusTone;
  icon?: 'check' | 'clock' | 'alert' | 'x' | 'pause' | 'moon' | 'offline';
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  label,
  tone = 'neutral',
  icon = 'check',
}) => {
  const toneClasses: Record<StatusTone, string> = {
    success: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-orange-700 dark:text-orange-400',
    danger: 'text-red-700 dark:text-red-400',
    purple: 'text-purple-700 dark:text-purple-300',
    neutral: 'text-slate-600 dark:text-slate-400',
  };

  const IconMap = {
    check: CheckCircle2,
    clock: Clock,
    alert: AlertTriangle,
    x: XCircle,
    pause: PauseCircle,
    moon: Moon,
    offline: PowerOff,
  };

  const Icon = IconMap[icon];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${toneClasses[tone]}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};
