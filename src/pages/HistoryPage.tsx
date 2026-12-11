import React, { useMemo, useState } from 'react';
import { History, Search, Star } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';
import { StatusIndicator } from '../components/StatusIndicator';

export const HistoryPage: React.FC = () => {
  const { deliveryHistory } = useDriverData();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'delivered' | 'cancelled'>('all');

  const filtered = useMemo(() => {
    return deliveryHistory.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        item.pickup_store_name.toLowerCase().includes(q) ||
        item.delivery_address.toLowerCase().includes(q) ||
        item.order_id.toLowerCase().includes(q)
      );
    });
  }, [deliveryHistory, filter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Delivery History
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Completed and cancelled delivery log synced with Zaplocal orders.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442]">
          {(['all', 'delivered', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-purple-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by store name, delivery address, or order ID..."
          className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] pl-10 pr-4 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-12 text-center">
          <History className="h-9 w-9 text-slate-400 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
            No matching delivery records
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Completed deliveries will appear here with timestamps, distance, and payout amounts.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8E5F3] dark:border-[#2A2442] text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Order</th>
                <th className="py-3.5 px-4 font-semibold">Route</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Distance</th>
                <th className="py-3.5 px-4 font-semibold text-right">Fee</th>
                <th className="py-3.5 px-4 font-semibold text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E5F3] dark:divide-[#2A2442]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F7F6FB]/70 dark:hover:bg-[#1E1933]/50">
                  <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap">
                    <div>#{item.order_id.slice(0, 8)}</div>
                    <div className="text-slate-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.pickup_store_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                      {item.delivery_address}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusIndicator
                      label={item.status === 'delivered' ? 'Delivered' : 'Cancelled'}
                      tone={item.status === 'delivered' ? 'success' : 'danger'}
                      icon={item.status === 'delivered' ? 'check' : 'x'}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                    {item.distance_km} km
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-semibold">
                    ₹{Number(item.delivery_fee).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-xs">
                    {item.customer_rating ? (
                      <span className="inline-flex items-center gap-1">
                        {item.customer_rating} <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
