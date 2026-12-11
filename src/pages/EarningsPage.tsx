import React, { useMemo, useState } from 'react';
import { Wallet, ArrowUpRight, Landmark, Smartphone, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusIndicator } from '../components/StatusIndicator';

export const EarningsPage: React.FC = () => {
  const { profile } = useAuth();
  const { earnings, payouts, requestPayout } = useDriverData();
  const { showToast } = useToast();

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<'upi' | 'bank_transfer'>('upi');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let daily = 0;
    let weekly = 0;
    let monthly = 0;
    let settledTotal = 0;

    earnings.forEach((e) => {
      const amt = Number(e.total_amount || 0);
      const dt = new Date(e.earned_at);
      if (dt >= startOfDay) daily += amt;
      if (dt >= startOfWeek) weekly += amt;
      if (dt >= startOfMonth) monthly += amt;
      if (e.earning_status === 'settled') settledTotal += amt;
    });

    const claimed = payouts
      .filter((p) => ['requested', 'processing', 'paid'].includes(p.payout_status))
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);

    return {
      daily,
      weekly,
      monthly,
      payable: Math.max(0, settledTotal - claimed),
    };
  }, [earnings, payouts]);

  const handleConfirmPayout = async () => {
    const num = Number(withdrawAmount);
    if (!Number.isFinite(num) || num <= 0) {
      showToast('Invalid Amount', 'Enter a valid withdrawal amount.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await requestPayout(num, payoutMethod);
      setWithdrawAmount('');
      setConfirmOpen(false);
    } catch (err) {
      showToast('Withdrawal Blocked', err instanceof Error ? err.message : 'Unable to submit withdrawal.', 'error');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Earnings &amp; Payouts
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Transparent ledger of base pay, distance fees, night shift bonuses, tips, and verified adjustments.
        </p>
      </div>

      {/* Period Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Today</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            ₹{summary.daily.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">This Week</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            ₹{summary.weekly.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">This Month</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            ₹{summary.monthly.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl bg-purple-700 text-white p-5">
          <p className="text-xs text-purple-100">Total Payable Balance</p>
          <p className="mt-1 font-mono-num text-2xl font-bold">
            ₹{summary.payable.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Withdrawal Request & Payment Destinations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-purple-700 dark:text-purple-300" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Request Withdrawal
            </h2>
          </div>

          <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Landmark className="h-3.5 w-3.5" /> Bank Account
              </span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {profile?.bank_account_last4 ? `****${profile.bank_account_last4} (${profile.bank_ifsc_or_routing})` : 'Not set'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Smartphone className="h-3.5 w-3.5" /> UPI ID
              </span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {profile?.upi_id || 'Not set'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPayoutMethod('upi')}
              className={`min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer ${
                payoutMethod === 'upi'
                  ? 'border-purple-700 bg-purple-700 text-white'
                  : 'border-[#E8E5F3] dark:border-[#2A2442]'
              }`}
            >
              UPI Transfer
            </button>
            <button
              type="button"
              onClick={() => setPayoutMethod('bank_transfer')}
              className={`min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer ${
                payoutMethod === 'bank_transfer'
                  ? 'border-purple-700 bg-purple-700 text-white'
                  : 'border-[#E8E5F3] dark:border-[#2A2442]'
              }`}
            >
              Bank Transfer
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Amount (₹)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder={`Max ₹${summary.payable.toFixed(2)}`}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm font-mono-num"
            />
          </div>

          <button
            type="button"
            disabled={summary.payable <= 0 || !withdrawAmount}
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <span>Submit Withdrawal Request</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Withdrawal requests are verified server-side via Edge Function. Actual settlement depends on your configured payout gateway.
            </span>
          </p>
        </div>

        {/* Payout History */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Payout History
          </h2>
          {payouts.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              No payout requests submitted yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8E5F3] dark:border-[#2A2442] text-slate-500">
                    <th className="py-2.5 pr-3">Requested</th>
                    <th className="py-2.5 pr-3">Destination</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Transaction ID</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E5F3] dark:divide-[#2A2442]">
                  {payouts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-3 font-mono">
                        {new Date(p.requested_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-3">{p.destination_summary}</td>
                      <td className="py-3 pr-3">
                        <StatusIndicator
                          label={p.payout_status}
                          tone={
                            p.payout_status === 'paid'
                              ? 'success'
                              : p.payout_status === 'failed'
                                ? 'danger'
                                : 'warning'
                          }
                          icon={
                            p.payout_status === 'paid'
                              ? 'check'
                              : p.payout_status === 'failed'
                                ? 'x'
                                : 'clock'
                          }
                        />
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-500">
                        {p.transaction_id || 'Pending gateway'}
                      </td>
                      <td className="py-3 text-right font-mono-num font-bold">
                        ₹{Number(p.amount).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Per-Order Itemized Earnings Breakdown */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Per-Order Earnings Ledger
        </h2>
        {earnings.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            Complete deliveries to see itemized base pay, distance fees, night bonuses, tips, and adjustments.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8E5F3] dark:border-[#2A2442] text-slate-500">
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 pr-3 text-right">Base</th>
                  <th className="py-3 pr-3 text-right">Distance</th>
                  <th className="py-3 pr-3 text-right">Night Bonus</th>
                  <th className="py-3 pr-3 text-right">Incentive</th>
                  <th className="py-3 pr-3 text-right">Tips</th>
                  <th className="py-3 pr-3 text-right">Adjustments</th>
                  <th className="py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5F3] dark:divide-[#2A2442]">
                {earnings.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3 pr-3">
                      <span className="font-mono">{new Date(e.earned_at).toLocaleDateString()}</span>
                      {e.adjustment_reason && (
                        <p className="text-[11px] text-orange-700 dark:text-orange-300 mt-0.5">
                          Note: {e.adjustment_reason}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-right font-mono-num">₹{Number(e.base_pay).toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-mono-num">₹{Number(e.distance_pay).toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-mono-num">₹{Number(e.night_bonus).toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-mono-num">₹{Number(e.incentive_bonus).toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-mono-num">₹{Number(e.tip_amount).toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-mono-num text-red-600 dark:text-red-400">
                      {Number(e.penalty_amount) > 0 ? `-₹${Number(e.penalty_amount).toFixed(2)}` : '₹0.00'}
                    </td>
                    <td className="py-3 text-right font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{Number(e.total_amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Withdrawal Request"
        description={`Submit a server-verified withdrawal request of ₹${Number(withdrawAmount || 0).toFixed(2)} via ${payoutMethod === 'upi' ? 'UPI' : 'Bank Transfer'}?`}
        confirmLabel="Submit Request"
        loading={submitting}
        onConfirm={() => void handleConfirmPayout()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
