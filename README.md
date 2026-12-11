# ZAPLOCAL DRIVER — 24/7 Delivery Partner Portal

**Your Delivery. Your Earnings. Your Freedom.**  
*Powering every delivery, day and night.*

The **Zaplocal Driver Portal** is the third independent web application in the Zaplocal hyperlocal e-commerce ecosystem, engineered to synchronize seamlessly with:

- **Customer Portal**: `https://zaplocal.vercel.app/`
- **Owner Portal**: `https://zaplocalowner.vercel.app/`
- **Driver Portal**: `https://zaplocaldriver.vercel.app/`

---

## Tech Stack

- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS v4, Lucide Icons, React Router
- **Backend & Realtime**: Shared Zaplocal Supabase Project (Auth, PostgreSQL, Realtime, Storage, Edge Functions)
- **Maps & Location**: `@vis.gl/react-google-maps` (Maps JS API + `Route.computeRoutes` + `AdvancedMarker`) & Browser Geolocation API
- **Installability**: Progressive Web App (`vite-plugin-pwa`) with offline fallback banner & iOS/Android install prompts

---

## Setup Instructions

### 1. Environment Variables

Copy `.env.example` to `.env` and populate your shared Zaplocal Supabase and Google Maps credentials:

```bash
cp .env.example .env
```

Required frontend variables (`VITE_*`):

- `VITE_SUPABASE_URL` — Same Supabase Project URL used by Customer & Owner portals
- `VITE_SUPABASE_ANON_KEY` — Public Supabase Anon Key (never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code)
- `VITE_GOOGLE_MAPS_API_KEY` — Browser-restricted Google Maps Platform API key

You can also connect your Supabase project directly inside the app via **Settings -> Supabase Connection & Schema Inspector**, which inspects existing tables in your `public` schema before applying migrations.

### 2. Inspect Existing Schema & Run Database Migration

1. Open your Supabase Dashboard **SQL Editor** (or use the built-in Schema Inspector in `/settings`).
2. Run `supabase/migrations/20261211_zaplocal_driver_portal.sql`.
   - Safely adds `driver_profiles`, `driver_documents`, `driver_availability`, `driver_locations`, `delivery_assignments`, `delivery_events`, `driver_incentive_rules`, `driver_earnings`, `driver_payouts`, `driver_notifications`, `driver_support_tickets`, `driver_support_messages`, and `driver_emergency_incidents`.
   - Non-destructively appends `assigned_driver_id` and `delivery_status` to your existing `orders` table if present.
   - Creates `owner_available_drivers_view` so the Owner Portal sees approved online drivers without exposing private licences, bank details, or documents.
   - Enables strict Row Level Security (RLS) and partial unique index `idx_unique_active_order_assignment` to prevent duplicate driver claims.

### 3. Deploy Supabase Edge Functions

```bash
supabase functions deploy driver-order-action
supabase functions deploy driver-payout-request
supabase functions deploy driver-sos-alert
```

Set `SUPABASE_SERVICE_ROLE_KEY` in Supabase Dashboard -> Edge Functions -> Secrets.

### 4. Local Development

```bash
npm install
npm run dev
```

Runs at `http://localhost:3000`.

### 5. Deploy to Vercel (`https://zaplocaldriver.vercel.app/`)

1. Import this repository in Vercel as a **Vite** project.
2. Build command: `npm run build` | Output directory: `dist`.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_MAPS_API_KEY`, `VITE_CUSTOMER_PORTAL_URL`, and `VITE_OWNER_PORTAL_URL` in Vercel Project Environment Variables.
4. `vercel.json` handles SPA client-side route rewrites and service-worker cache headers automatically.
5. In Google Cloud Console, restrict your `VITE_GOOGLE_MAPS_API_KEY` by HTTP referrer (`https://zaplocaldriver.vercel.app/*`) and enable only **Maps JavaScript API** and **Routes API**.
