import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, MessageCircle, HelpCircle } from 'lucide-react';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { StatusIndicator } from '../components/StatusIndicator';
import type { DriverSupportMessage, DriverSupportTicket } from '../types/driver';

const FAQS = [
  {
    q: 'How long does driver account verification take?',
    a: 'Once you upload clear photos of your Driving Licence, Vehicle RC, and Government ID, Zaplocal administrators review your profile before activating your Approved status.',
  },
  {
    q: 'Can two drivers accept the same order?',
    a: 'No. Order acceptance uses a PostgreSQL FOR UPDATE lock and a partial unique index on active assignments so only one partner can claim an order.',
  },
  {
    q: 'When does GPS location tracking run?',
    a: 'Location updates run only while you are actively Online or fulfilling a delivery and automatically pause when you go Offline or finish a drop.',
  },
  {
    q: 'How are Night Shift bonuses calculated?',
    a: 'Deliveries completed between 10:00 PM and 6:00 AM automatically apply the active night_bonus incentive rule configured in the database.',
  },
];

export const SupportPage: React.FC = () => {
  const { tickets, createSupportTicket, fetchTicketMessages, sendTicketMessage } = useDriverData();
  const { showToast } = useToast();

  const [category, setCategory] = useState<DriverSupportTicket['category']>('delivery_dispute');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DriverSupportMessage[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!selectedTicketId) {
      setMessages([]);
      return;
    }
    void fetchTicketMessages(selectedTicketId).then(setMessages);
  }, [fetchTicketMessages, selectedTicketId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createSupportTicket({ category, subject, description });
      setSubject('');
      setDescription('');
    } catch (err) {
      showToast('Ticket Error', err instanceof Error ? err.message : 'Unable to create ticket.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || !replyText.trim()) return;
    try {
      await sendTicketMessage(selectedTicketId, replyText);
      setReplyText('');
      const updated = await fetchTicketMessages(selectedTicketId);
      setMessages(updated);
    } catch (err) {
      showToast('Message Failed', err instanceof Error ? err.message : 'Could not send message.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Driver Support Center
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Raise delivery disputes, payment inquiries, or verification tickets and message support directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* New Support Ticket Form */}
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-purple-700 dark:text-purple-300" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Open Support Ticket
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Issue Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DriverSupportTicket['category'])}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 text-sm"
            >
              <option value="delivery_dispute">Delivery Dispute</option>
              <option value="payment_complaint">Payment / Payout Complaint</option>
              <option value="verification_help">Account Verification Assistance</option>
              <option value="store_issue">Store Issue</option>
              <option value="customer_issue">Customer Issue</option>
              <option value="app_issue">App / GPS Issue</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of the issue"
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Details</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include order ID, time, and details..."
              className="w-full rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-purple-700 hover:bg-purple-800 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        {/* Active Tickets & Live Chat Thread */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <MessageCircle className="h-5 w-5 text-purple-700 dark:text-purple-300" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Your Tickets &amp; Support Chat
              </h2>
            </div>

            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No support tickets created yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {tickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      selectedTicketId === t.id
                        ? 'border-purple-600 bg-purple-50/70 dark:bg-purple-950/40'
                        : 'border-[#E8E5F3] dark:border-[#2A2442] hover:bg-slate-50 dark:hover:bg-[#221D38]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {t.subject}
                      </span>
                      <StatusIndicator
                        label={t.status}
                        tone={
                          t.status === 'Resolved'
                            ? 'success'
                            : t.status === 'In Progress'
                              ? 'purple'
                              : 'warning'
                        }
                        icon={t.status === 'Resolved' ? 'check' : 'clock'}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 capitalize">
                      {t.category.replace(/_/g, ' ')} · {new Date(t.created_at).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedTicketId && (
            <div className="pt-4 border-t border-[#E8E5F3] dark:border-[#2A2442] space-y-3">
              <div className="max-h-52 overflow-y-auto space-y-2 rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-xs max-w-[85%] ${
                      m.sender_role === 'driver'
                        ? 'ml-auto bg-purple-700 text-white'
                        : 'bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442]'
                    }`}
                  >
                    <p>{m.body}</p>
                    <p className="mt-1 text-[10px] opacity-70">
                      {m.sender_role} · {new Date(m.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => void handleSendReply(e)} className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply to support..."
                  className="flex-1 min-h-[42px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-purple-700 text-white inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* FAQs */}
      <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="h-5 w-5 text-purple-700 dark:text-purple-300" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{item.q}</p>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
