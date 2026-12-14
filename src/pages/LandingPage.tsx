import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  MapPin,
  Wallet,
  Moon,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const LandingPage: React.FC = () => {
  const [shiftHours, setShiftHours] = useState(6);
  const [nightShift, setNightShift] = useState(true);
  const [vehicle, setVehicle] = useState<'Electric vehicle' | 'Scooter' | 'Motorcycle' | 'Bicycle'>('Electric vehicle');

  const avgOrdersPerHour = vehicle === 'Bicycle' ? 2.1 : 2.8;
  const estPerOrder = nightShift ? 68 : 48;
  const dailyEstimate = Math.round(shiftHours * avgOrdersPerHour * estPerOrder);
  const weeklyEstimate = dailyEstimate * 6;

  return (
    <div className="min-h-screen bg-[#F7F6FB] dark:bg-[#0D0B16] text-slate-900 dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#141122]/95 backdrop-blur-md border-b border-[#E8E5F3] dark:border-[#2A2442]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            CAFE 24/7 DRIVER
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#ecosystem" className="hover:text-purple-700 dark:hover:text-purple-300 transition-colors whitespace-nowrap shrink-0">
              Ecosystem
            </a>
            <a href="#shifts" className="hover:text-purple-700 dark:hover:text-purple-300 transition-colors whitespace-nowrap shrink-0">
              24/7 Shifts
            </a>
            <a href="#calculator" className="hover:text-purple-700 dark:hover:text-purple-300 transition-colors whitespace-nowrap shrink-0">
              Earnings
            </a>
            <Link to="/login" className="hover:text-purple-700 dark:hover:text-purple-300 transition-colors whitespace-nowrap shrink-0">
              Partner Login
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="min-h-[40px] inline-flex items-center justify-center rounded-xl bg-purple-700 hover:bg-purple-800 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Join as Partner
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-purple-700 dark:text-purple-300">
              Cafe 24/7 Driver · Day &amp; Night Operations
            </p>
            <h1
              className="mt-3 font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
            >
              Your Delivery. Your Earnings. Your Freedom.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Deliver hyperlocal orders from neighborhood stores straight to customers on your own schedule. Go online any hour—day or night—with transparent distance pay, instant order locking, and direct bank or UPI payouts.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>Start Onboarding</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] hover:bg-slate-50 dark:hover:bg-[#221D38] px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Driver Console</span>
              </Link>
              <PWAInstallButton variant="compact" />
            </div>

            <div className="mt-8 pt-6 border-t border-[#E8E5F3] dark:border-[#2A2442] grid grid-cols-3 gap-4">
              <div>
                <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">24 / 7</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Flexible shift windows</p>
              </div>
              <div>
                <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">100%</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Customer tips retained</p>
              </div>
              <div>
                <p className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">Real-time</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Store &amp; customer sync</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-[#E8E5F3] dark:border-[#2A2442] bg-purple-950 relative">
              <img
                src="/src/assets/images/hero_driver_delivery_1796996813206.jpg"
                alt="Cafe 24/7 delivery partner riding an electric scooter at twilight"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="text-xs font-medium text-purple-200">
                    Powering every delivery, day and night
                  </p>
                  <p className="mt-1 text-base font-semibold">
                    Synchronized dispatch with local Cafe 24/7 stores
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem Integration Bento Grid */}
      <section id="ecosystem" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E8E5F3] dark:border-[#2A2442]">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            01. Connected across all three Cafe 24/7 platforms
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Every delivery flows through a single shared backend—preventing duplicate dispatches and keeping store owners and customers updated at every handoff.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Atomic Order Dispatch Flow
              </h3>
              <span className="text-xs font-mono text-purple-700 dark:text-purple-300">
                Customer → Store → Driver
              </span>
            </div>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4">
                <p className="font-mono text-xs text-slate-500">Step 1 · Customer Portal</p>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">Order Placed</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Customers checkout on zaplocal.vercel.app with live address coordinates.
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4">
                <p className="font-mono text-xs text-slate-500">Step 2 · Owner Portal</p>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">Ready for Pickup</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Store owners confirm preparation on zaplocalowner.vercel.app.
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4">
                <p className="font-mono text-xs text-slate-500">Step 3 · Driver Portal</p>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">Locked &amp; Delivered</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  First approved partner to accept locks the order atomically via PostgreSQL.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 flex flex-col justify-between">
            <div>
              <ShieldCheck className="h-6 w-6 text-purple-700 dark:text-purple-300" />
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                Built-In Safety &amp; Privacy
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                GPS tracking operates strictly during active online shifts or deliveries and pauses automatically offline. Sensitive licences and bank details remain hidden from store owners.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#E8E5F3] dark:border-[#2A2442] text-xs text-slate-500 dark:text-slate-400">
              One-tap SOS incident log &amp; emergency contact alert
            </div>
          </div>
        </div>
      </section>

      {/* 24/7 Shifts & Night Mode Showcase */}
      <section id="shifts" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E8E5F3] dark:border-[#2A2442]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E8E5F3] dark:border-[#2A2442]">
            <img
              src="/src/assets/images/night_shift_rider_1796996813238.jpg"
              alt="Delivery partner navigating at night using mobile mount"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover min-h-[260px]"
            />
          </div>
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 sm:p-8 flex flex-col justify-center">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              02. Work day shifts, late nights, or split hours
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              No mandatory minimum login quotas. Toggle Online, take a Break whenever needed, or activate Night Delivery Mode with dark-adapted contrast and automatic night bonus rules.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Preferred Shift Planner</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Set weekly availability windows without penalties.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Moon className="h-5 w-5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Night Shift Bonuses</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Extra per-order bonus between 10 PM and 6 AM.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Google Maps Routing</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Live store-to-customer routes and one-tap navigation.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Wallet className="h-5 w-5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Transparent Ledger</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Itemized base pay, distance, bonuses, and tips.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Earning Estimator & Requirements */}
      <section id="calculator" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E8E5F3] dark:border-[#2A2442]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              03. Estimate your shift earnings
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Illustrative estimator based on configurable base rates and night incentives. Actual earnings depend on verified completed orders.
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex justify-between text-sm font-medium mb-2">
                  <span>Daily active hours</span>
                  <span className="font-mono-num font-bold text-purple-700 dark:text-purple-300">{shiftHours} hrs / day</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={shiftHours}
                  onChange={(e) => setShiftHours(Number(e.target.value))}
                  className="w-full accent-purple-700"
                />
              </div>

              <div>
                <span className="block text-sm font-medium mb-2">Vehicle type</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Electric vehicle', 'Scooter', 'Motorcycle', 'Bicycle'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVehicle(v)}
                      className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        vehicle === v
                          ? 'border-purple-700 bg-purple-700 text-white'
                          : 'border-[#E8E5F3] dark:border-[#2A2442] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#221D38]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Include Night Shift (10 PM – 6 AM)</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Includes night delivery bonus rules</p>
                </div>
                <input
                  type="checkbox"
                  checked={nightShift}
                  onChange={(e) => setNightShift(e.target.checked)}
                  className="h-5 w-5 accent-purple-700"
                />
              </label>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl bg-purple-50 dark:bg-purple-950/50 p-4">
                  <p className="text-xs text-purple-800 dark:text-purple-200">Estimated Daily</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-purple-900 dark:text-white">
                    ₹{dailyEstimate.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-purple-50 dark:bg-purple-950/50 p-4">
                  <p className="text-xs text-purple-800 dark:text-purple-200">6-Day Weekly Potential</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-purple-900 dark:text-white">
                    ₹{weeklyEstimate.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Partner Onboarding Checklist
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                {[
                  'Valid government ID and profile photograph',
                  'Driving licence & vehicle registration (for motorized vehicles)',
                  'Active smartphone with GPS & mobile data',
                  'Bank account or UPI ID for verified payouts',
                  'Emergency contact number for 24/7 shift safety',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E8E5F3] dark:border-[#2A2442]">
              <Link
                to="/register"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-sm font-semibold text-white transition-colors"
              >
                <span>Create Driver Account</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#141122] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            CAFE 24/7 DRIVER · Powering every delivery, day and night.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="https://zaplocal.vercel.app/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-700">
              Customer Portal <ExternalLink className="h-3 w-3" />
            </a>
            <a href="https://zaplocalowner.vercel.app/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-purple-700">
              Owner Portal <ExternalLink className="h-3 w-3" />
            </a>
            <Link to="/settings" className="hover:text-purple-700">Supabase Setup</Link>
            <Link to="/login" className="hover:text-purple-700">Driver Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
