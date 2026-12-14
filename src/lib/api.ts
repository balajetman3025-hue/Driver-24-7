import { io, type Socket } from 'socket.io-client';

const DRIVER_API_TOKEN_KEY = 'cafe247_driver_api_token';

function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || '').trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:3000';
    }
  }
  return 'https://zaplocal.onrender.com';
}

export const API_BASE_URL = resolveApiBaseUrl();
export const CUSTOMER_PORTAL_URL =
  (import.meta.env.VITE_CUSTOMER_PORTAL_URL as string | undefined)?.trim() || 'https://zaplocal.vercel.app';
export const OWNER_PORTAL_URL =
  (import.meta.env.VITE_OWNER_PORTAL_URL as string | undefined)?.trim() || 'https://zaplocalowner.vercel.app';
export const DRIVER_PORTAL_URL =
  (import.meta.env.VITE_DRIVER_PORTAL_URL as string | undefined)?.trim() || 'https://drivercafe24.vercel.app';

let driverApiToken: string | null = null;

export function getDriverApiToken(): string | null {
  if (driverApiToken) return driverApiToken;
  try {
    driverApiToken = typeof window !== 'undefined' ? window.localStorage.getItem(DRIVER_API_TOKEN_KEY) : null;
    return driverApiToken;
  } catch {
    return null;
  }
}

export function setDriverApiToken(token: string | null): void {
  driverApiToken = token;
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        window.localStorage.setItem(DRIVER_API_TOKEN_KEY, token);
      } else {
        window.localStorage.removeItem(DRIVER_API_TOKEN_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export async function driverApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'ZapLocal');
  const token = getDriverApiToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    const errMsg = (data as { error?: string })?.error || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function exchangeDriverSupabaseToken(accessToken: string): Promise<void> {
  try {
    const res = await driverApiRequest<{ token?: string }>('/auth/supabase', {
      method: 'POST',
      body: JSON.stringify({ access_token: accessToken, role: 'driver' }),
    });
    if (res.token) {
      setDriverApiToken(res.token);
    }
  } catch {
    // Non-blocking if backend uses separate driver registration or is unreachable
  }
}

export interface BackendDriverOrder {
  id: string;
  order_code: string;
  shop_id: string;
  shop_name?: string;
  shop_address?: string;
  shop_phone?: string;
  shop_lat?: number;
  shop_lng?: number;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  delivery_address: string;
  delivery_lat?: number;
  delivery_lng?: number;
  order_status: string;
  delivery_fee?: number;
  final_amount?: number;
  payment_method?: string;
  driver_id?: string | null;
  eta_mins?: number | null;
  created_at: string;
  updated_at: string;
  items?: Array<{ product_name: string; quantity: number }>;
}

export function subscribeToDriverRealtime(onEvent: () => void): () => void {
  const token = getDriverApiToken();
  if (!token) return () => {};

  const socket: Socket = io(API_BASE_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  socket.on('order:updated', onEvent);
  socket.on('order:new', onEvent);
  socket.on('driver:location', onEvent);

  return () => {
    socket.disconnect();
  };
}
