import React, { useState } from 'react';
import {
  Database,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Copy,
  KeyRound,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  clearSupabaseRuntimeConfig,
  DRIVER_PORTAL_TABLES,
  ECOSYSTEM_CORE_TABLES,
  getSupabaseCredentials,
  saveSupabaseRuntimeConfig,
} from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const SupabaseSetupCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { configured, schemaStatus, refreshSchemaStatus } = useAuth();
  const { showToast } = useToast();
  const creds = getSupabaseCredentials();

  const [url, setUrl] = useState(creds.url);
  const [anonKey, setAnonKey] = useState(creds.anonKey);
  const [inspecting, setInspecting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      saveSupabaseRuntimeConfig(url, anonKey);
      setInspecting(true);
      const res = await refreshSchemaStatus();
      setInspecting(false);
      if (res.connected) {
        showToast('Supabase Connected', 'Schema inspection completed against your Zaplocal project.', 'success');
      } else {
        showToast('Connection Issue', res.error || 'Could not reach Supabase REST endpoint.', 'warning');
      }
    } catch (err) {
      setInspecting(false);
      showToast('Invalid Configuration', err instanceof Error ? err.message : 'Check URL and Anon Key.', 'error');
    }
  };

  const handleInspect = async () => {
    setInspecting(true);
    const res = await refreshSchemaStatus();
    setInspecting(false);
    if (res.connected) {
      showToast('Schema Inspected', `${res.existingTables.length} public tables detected.`, 'success');
    } else {
      showToast('Inspection Failed', res.error || 'Unable to inspect schema.', 'error');
    }
  };

  const handleClear = async () => {
    clearSupabaseRuntimeConfig();
    setUrl('');
    setAnonKey('');
    await refreshSchemaStatus();
    showToast('Runtime Config Cleared', 'Reverted to environment variables.', 'info');
  };

  const copyEnvTemplate = () => {
    const template = `VITE_SUPABASE_URL=${url || 'https://your-project-ref.supabase.co'}\nVITE_SUPABASE_ANON_KEY=${anonKey || 'your-public-anon-key'}\nVITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key`;
    void navigator.clipboard?.writeText(template);
    showToast('Copied .env Template', 'Paste into your .env file or Vercel Environment Variables.', 'success');
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Shared Cafe 24/7 Supabase Connection &amp; Schema Inspector
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Connect the exact same Supabase project powering{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">zaplocal.vercel.app</span> and{' '}
              <span className="font-medium text-slate-800 dark:text-slate-200">zaplocalowner.vercel.app</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyEnvTemplate}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy .env</span>
          </button>
          {configured && (
            <button
              type="button"
              onClick={() => void handleInspect()}
              disabled={inspecting}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${inspecting ? 'animate-spin' : ''}`} />
              <span>Inspect Tables</span>
            </button>
          )}
        </div>
      </div>

      {!configured && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900 p-3.5 text-xs text-orange-800 dark:text-orange-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Supabase credentials are not set in <code className="font-mono">.env</code>. Authentication, real-time order locking, GPS uploads, and payouts remain disabled until connected.
          </span>
        </div>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Supabase Project URL (VITE_SUPABASE_URL)
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-project-ref.supabase.co"
            className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-600"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Public Anon Key (VITE_SUPABASE_ANON_KEY)
          </label>
          <div className="relative">
            <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] pl-10 pr-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-600"
              required
            />
          </div>
        </div>
        <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Security note: Never enter or expose a <code className="font-mono">service_role</code> key in the browser.
          </p>
          <div className="flex items-center gap-2">
            {creds.source === 'runtime' && (
              <button
                type="button"
                onClick={() => void handleClear()}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-3.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#221D38] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Disconnect</span>
              </button>
            )}
            <button
              type="submit"
              disabled={inspecting}
              className="min-h-[44px] rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {inspecting ? 'Connecting...' : 'Connect & Inspect Schema'}
            </button>
          </div>
        </div>
      </form>

      {!compact && schemaStatus && (
        <div className="mt-6 pt-5 border-t border-[#E8E5F3] dark:border-[#2A2442] space-y-5">
          {schemaStatus.error ? (
            <div className="flex items-center gap-2 text-xs text-red-700 dark:text-red-400">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{schemaStatus.error}</span>
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                  Existing Zaplocal Ecosystem Tables Detected
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ECOSYSTEM_CORE_TABLES.map((tbl) => {
                    const exists = schemaStatus.ecosystemTablesPresent[tbl];
                    return (
                      <div
                        key={tbl}
                        className="flex items-center justify-between rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 py-2 text-xs"
                      >
                        <span className="font-mono text-slate-800 dark:text-slate-200">{tbl}</span>
                        {exists ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                  Driver Portal Schema Status (Run <code className="font-mono">supabase/migrations/20261211_zaplocal_driver_portal.sql</code> if missing)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {DRIVER_PORTAL_TABLES.map((tbl) => {
                    const exists = schemaStatus.driverTablesPresent[tbl];
                    return (
                      <div
                        key={tbl}
                        className="flex items-center justify-between rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 py-2 text-xs"
                      >
                        <span className="font-mono truncate text-slate-800 dark:text-slate-200">{tbl}</span>
                        {exists ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-orange-700 dark:text-orange-400 font-medium shrink-0">
                            <XCircle className="h-3.5 w-3.5" /> Pending SQL
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
