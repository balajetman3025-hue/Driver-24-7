import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { SchemaInspectionResult } from '../types/driver';

const CONFIG_STORAGE_KEY = 'zaplocal_driver_supabase_config_v1';
const DEFAULT_SUPABASE_URL = 'https://ggryvhtcgdfwiwztdkpa.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_WMCLvsijT2aakkv3TP9vsQ_xUWYAPxV';

interface StoredSupabaseConfig {
  url: string;
  anonKey: string;
}

export const ECOSYSTEM_CORE_TABLES = ['profiles', 'stores', 'orders', 'order_items'] as const;

export const DRIVER_PORTAL_TABLES = [
  'driver_profiles',
  'driver_documents',
  'driver_availability',
  'driver_locations',
  'delivery_assignments',
  'delivery_events',
  'driver_incentive_rules',
  'driver_earnings',
  'driver_payouts',
  'driver_notifications',
  'driver_support_tickets',
  'driver_support_messages',
  'driver_emergency_incidents',
] as const;

export function getSupabaseCredentials(): { url: string; anonKey: string; source: 'env' | 'runtime' | 'none' } {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

  if (
    envUrl &&
    envKey &&
    !envUrl.includes('your-project-ref') &&
    !envKey.includes('your-public-anon-key')
  ) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredSupabaseConfig;
      if (parsed.url?.startsWith('https://') && parsed.anonKey?.length > 20) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim(), source: 'runtime' };
      }
    }
  } catch {
    // Ignore storage parse failure
  }

  return { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_ANON_KEY, source: 'env' };
}

export function isSupabaseConfigured(): boolean {
  const creds = getSupabaseCredentials();
  return Boolean(creds.url && creds.anonKey);
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseCredentials();
  if (!url || !anonKey) {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }

  const signature = `${url}|${anonKey}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    cachedSignature = signature;
  }

  return cachedClient;
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string): void {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();
  if (!cleanUrl.startsWith('https://') || !cleanUrl.includes('.supabase.')) {
    throw new Error('Please enter a valid https://<project-ref>.supabase.co URL.');
  }
  if (cleanKey.length < 20 || cleanKey.includes('service_role')) {
    throw new Error('Provide a valid public Supabase Anon Key (never use a service_role key).');
  }
  window.localStorage.setItem(
    CONFIG_STORAGE_KEY,
    JSON.stringify({ url: cleanUrl, anonKey: cleanKey })
  );
  cachedClient = null;
  cachedSignature = '';
}

export function clearSupabaseRuntimeConfig(): void {
  window.localStorage.removeItem(CONFIG_STORAGE_KEY);
  cachedClient = null;
  cachedSignature = '';
}

/**
 * Inspects the connected Supabase public REST OpenAPI schema to discover existing
 * Zaplocal ecosystem tables (profiles, stores, orders) and driver portal tables.
 */
export async function inspectSupabaseSchema(): Promise<SchemaInspectionResult> {
  const { url, anonKey } = getSupabaseCredentials();
  if (!url || !anonKey) {
    return {
      connected: false,
      projectUrl: '',
      existingTables: [],
      ecosystemTablesPresent: {},
      driverTablesPresent: {},
      error: 'Supabase URL and Anon Key are not configured yet.',
    };
  }

  try {
    const response = await fetch(`${url}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: 'application/openapi+json',
      },
    });

    if (!response.ok) {
      const authSettings = await fetch(`${url}/auth/v1/settings`, {
        headers: { apikey: anonKey },
      });
      if (authSettings.ok) {
        return {
          connected: true,
          projectUrl: url,
          existingTables: [],
          ecosystemTablesPresent: {},
          driverTablesPresent: {},
        };
      }
      return {
        connected: false,
        projectUrl: url,
        existingTables: [],
        ecosystemTablesPresent: {},
        driverTablesPresent: {},
        error: `Supabase REST introspection returned HTTP ${response.status}. Verify your project URL and Anon Key.`,
      };
    }

    const spec = (await response.json()) as {
      paths?: Record<string, unknown>;
      definitions?: Record<string, unknown>;
    };

    const pathTables = Object.keys(spec.paths ?? {})
      .map((p) => p.replace(/^\//, ''))
      .filter((name) => Boolean(name) && !name.startsWith('rpc/'));

    const defTables = Object.keys(spec.definitions ?? {});
    const existingSet = new Set([...pathTables, ...defTables]);
    const existingTables = Array.from(existingSet).sort();

    const ecosystemTablesPresent: Record<string, boolean> = {};
    ECOSYSTEM_CORE_TABLES.forEach((tbl) => {
      ecosystemTablesPresent[tbl] = existingSet.has(tbl);
    });

    const driverTablesPresent: Record<string, boolean> = {};
    DRIVER_PORTAL_TABLES.forEach((tbl) => {
      driverTablesPresent[tbl] = existingSet.has(tbl);
    });

    return {
      connected: true,
      projectUrl: url,
      existingTables,
      ecosystemTablesPresent,
      driverTablesPresent,
    };
  } catch (err) {
    return {
      connected: false,
      projectUrl: url,
      existingTables: [],
      ecosystemTablesPresent: {},
      driverTablesPresent: {},
      error: err instanceof Error ? err.message : 'Unable to reach Supabase project.',
    };
  }
}
