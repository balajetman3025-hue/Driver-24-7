-- ============================================================================
-- ZAPLOCAL DRIVER — 24/7 DELIVERY PARTNER PORTAL DATABASE MIGRATION
-- Target: Shared Zaplocal Supabase PostgreSQL Project
-- Compatible with Customer Portal (zaplocal.vercel.app) & Owner Portal (zaplocalowner.vercel.app)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. DRIVER PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  avatar_url TEXT,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('Bicycle', 'Motorcycle', 'Scooter', 'Electric vehicle', 'Other')),
  vehicle_reg_number TEXT NOT NULL DEFAULT '',
  driving_licence_number TEXT NOT NULL DEFAULT '',
  emergency_contact_name TEXT NOT NULL DEFAULT '',
  emergency_contact_phone TEXT NOT NULL DEFAULT '',
  bank_account_holder TEXT DEFAULT '',
  bank_account_last4 TEXT DEFAULT '',
  bank_ifsc_or_routing TEXT DEFAULT '',
  upi_id TEXT DEFAULT '',
  account_status TEXT NOT NULL DEFAULT 'Pending verification'
    CHECK (account_status IN ('Pending verification', 'Approved', 'Rejected', 'Suspended')),
  rejection_reason TEXT,
  mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_shift_start TEXT DEFAULT '08:00',
  preferred_shift_end TEXT DEFAULT '20:00',
  night_shift_opted_in BOOLEAN NOT NULL DEFAULT TRUE,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_profiles_status_city
  ON public.driver_profiles (account_status, city);

DROP TRIGGER IF EXISTS trg_driver_profiles_updated_at ON public.driver_profiles;
CREATE TRIGGER trg_driver_profiles_updated_at
  BEFORE UPDATE ON public.driver_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. DRIVER DOCUMENTS (Stored in private Supabase Storage bucket 'driver-documents')
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('driving_licence_front', 'driving_licence_back', 'vehicle_rc', 'government_id', 'profile_photo', 'insurance')),
  storage_path TEXT NOT NULL,
  document_number TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  reviewer_notes TEXT,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (driver_id, doc_type)
);

CREATE INDEX IF NOT EXISTS idx_driver_documents_driver ON public.driver_documents (driver_id);

DROP TRIGGER IF EXISTS trg_driver_documents_updated_at ON public.driver_documents;
CREATE TRIGGER trg_driver_documents_updated_at
  BEFORE UPDATE ON public.driver_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. DRIVER AVAILABILITY (24/7 Shift & Night Mode State)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_availability (
  driver_id UUID PRIMARY KEY REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  availability_mode TEXT NOT NULL DEFAULT 'offline' CHECK (availability_mode IN ('offline', 'online', 'break', 'night_shift')),
  current_shift_started_at TIMESTAMPTZ,
  break_started_at TIMESTAMPTZ,
  auto_availability_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_hours JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_driver_availability_updated_at ON public.driver_availability;
CREATE TRIGGER trg_driver_availability_updated_at
  BEFORE UPDATE ON public.driver_availability
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. DRIVER GPS LOGS (Active shift GPS telemetry only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_gps_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  assignment_id UUID,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  heading DOUBLE PRECISION,
  speed_mps DOUBLE PRECISION,
  accuracy_meters DOUBLE PRECISION,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_gps_logs_driver_time
  ON public.driver_gps_logs (driver_id, recorded_at DESC);

-- ----------------------------------------------------------------------------
-- 5. DELIVERY ASSIGNMENTS (Atomic Order Locking & Synchronization)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL,
  store_id UUID,
  driver_id UUID REFERENCES public.driver_profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending_acceptance'
    CHECK (status IN ('pending_acceptance', 'assigned', 'arrived_at_store', 'picked_up', 'in_transit', 'delivered', 'cancelled', 'rejected')),
  pickup_store_name TEXT NOT NULL,
  pickup_address TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION,
  pickup_lng DOUBLE PRECISION,
  customer_name TEXT NOT NULL DEFAULT 'Customer',
  customer_phone_masked TEXT,
  delivery_address TEXT NOT NULL,
  delivery_lat DOUBLE PRECISION,
  delivery_lng DOUBLE PRECISION,
  distance_km NUMERIC(6,2) NOT NULL DEFAULT 0,
  estimated_minutes INTEGER NOT NULL DEFAULT 25,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Prepaid',
  special_instructions TEXT DEFAULT '',
  offer_expires_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  arrived_store_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  started_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  customer_rating INTEGER CHECK (customer_rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CRITICAL LOCK: Prevent two drivers from holding an active assignment on the same order
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_order_assignment
  ON public.delivery_assignments (order_id)
  WHERE status IN ('assigned', 'arrived_at_store', 'picked_up', 'in_transit');

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_driver_status
  ON public.delivery_assignments (driver_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_store_status
  ON public.delivery_assignments (store_id, status);

DROP TRIGGER IF EXISTS trg_delivery_assignments_updated_at ON public.delivery_assignments;
CREATE TRIGGER trg_delivery_assignments_updated_at
  BEFORE UPDATE ON public.delivery_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. DELIVERY AUDIT EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  order_id UUID NOT NULL,
  actor_id UUID REFERENCES auth.users(id),
  actor_role TEXT NOT NULL CHECK (actor_role IN ('driver', 'owner', 'admin', 'system')),
  previous_status TEXT,
  new_status TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_events_assignment ON public.delivery_events (assignment_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 7. CONFIGURABLE INCENTIVE RULES & DRIVER EARNINGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_incentive_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name TEXT NOT NULL,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('base_rate', 'distance_rate', 'night_bonus', 'peak_surge', 'milestone_challenge')),
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  min_deliveries INTEGER DEFAULT 0,
  start_hour INTEGER CHECK (start_hour BETWEEN 0 AND 23),
  end_hour INTEGER CHECK (end_hour BETWEEN 0 AND 23),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.driver_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  order_id UUID,
  base_pay NUMERIC(10,2) NOT NULL DEFAULT 0,
  distance_pay NUMERIC(10,2) NOT NULL DEFAULT 0,
  night_bonus NUMERIC(10,2) NOT NULL DEFAULT 0,
  incentive_bonus NUMERIC(10,2) NOT NULL DEFAULT 0,
  tip_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  penalty_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  adjustment_reason TEXT,
  total_amount NUMERIC(10,2) GENERATED ALWAYS AS (
    GREATEST(0, base_pay + distance_pay + night_bonus + incentive_bonus + tip_amount - penalty_amount)
  ) STORED,
  earning_status TEXT NOT NULL DEFAULT 'settled' CHECK (earning_status IN ('pending', 'settled', 'paid_out', 'disputed')),
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_earnings_driver_date
  ON public.driver_earnings (driver_id, earned_at DESC);

-- ----------------------------------------------------------------------------
-- 8. DRIVER PAYOUTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  payout_method TEXT NOT NULL CHECK (payout_method IN ('bank_transfer', 'upi')),
  destination_summary TEXT NOT NULL,
  payout_status TEXT NOT NULL DEFAULT 'requested' CHECK (payout_status IN ('requested', 'processing', 'paid', 'failed', 'cancelled')),
  transaction_id TEXT,
  provider_reference TEXT,
  failure_reason TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_payouts_driver ON public.driver_payouts (driver_id, requested_at DESC);

DROP TRIGGER IF EXISTS trg_driver_payouts_updated_at ON public.driver_payouts;
CREATE TRIGGER trg_driver_payouts_updated_at
  BEFORE UPDATE ON public.driver_payouts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. DRIVER NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('order_request', 'order_cancelled', 'pickup_confirmed', 'location_update', 'payment', 'incentive', 'owner_message', 'verification', 'sos')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_driver_notifications_driver_read
  ON public.driver_notifications (driver_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 10. DRIVER SUPPORT TICKETS & REAL-TIME CHAT MESSAGES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('delivery_dispute', 'payment_complaint', 'verification_help', 'store_issue', 'customer_issue', 'app_issue', 'other')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.driver_support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.driver_support_tickets(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id),
  sender_role TEXT NOT NULL CHECK (sender_role IN ('driver', 'support', 'system')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_driver_support_tickets_updated_at ON public.driver_support_tickets;
CREATE TRIGGER trg_driver_support_tickets_updated_at
  BEFORE UPDATE ON public.driver_support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. EMERGENCY SOS & SAFETY INCIDENTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.driver_emergency_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.driver_profiles(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.delivery_assignments(id) ON DELETE SET NULL,
  incident_type TEXT NOT NULL CHECK (incident_type IN ('sos', 'accident', 'customer_issue', 'store_issue', 'unsafe_location')),
  description TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  emergency_contact_notified BOOLEAN NOT NULL DEFAULT FALSE,
  support_acknowledged_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_driver_emergency_incidents_updated_at ON public.driver_emergency_incidents;
CREATE TRIGGER trg_driver_emergency_incidents_updated_at
  BEFORE UPDATE ON public.driver_emergency_incidents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. SAFE NON-DESTRUCTIVE SYNC WITH EXISTING ZAPLOCAL 'orders' TABLE
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'orders'
  ) THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='assigned_driver_id') THEN
      ALTER TABLE public.orders ADD COLUMN assigned_driver_id UUID REFERENCES public.driver_profiles(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='delivery_status') THEN
      ALTER TABLE public.orders ADD COLUMN delivery_status TEXT DEFAULT 'awaiting_preparation';
    END IF;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 13. OWNER-SAFE VIEW (Never exposes licences, bank accounts, or private docs)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.owner_available_drivers_view
WITH (security_invoker = true) AS
SELECT
  dp.id AS driver_id,
  dp.full_name,
  dp.avatar_url,
  dp.city,
  dp.vehicle_type,
  dp.account_status,
  dp.rating_avg,
  dp.total_deliveries,
  COALESCE(da.is_online, FALSE) AS is_online,
  COALESCE(da.availability_mode, 'offline') AS availability_mode,
  da.last_heartbeat_at
FROM public.driver_profiles dp
LEFT JOIN public.driver_availability da ON da.driver_id = dp.id
WHERE dp.account_status = 'Approved';

-- ----------------------------------------------------------------------------
-- 14. ATOMIC ORDER LOCKING & TRANSITION FUNCTIONS (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_delivery_assignment(
  p_assignment_id UUID,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL
)
RETURNS public.delivery_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_driver_id UUID := auth.uid();
  v_status TEXT;
  v_assignment public.delivery_assignments;
BEGIN
  IF v_driver_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT account_status INTO v_status
  FROM public.driver_profiles
  WHERE id = v_driver_id;

  IF v_status IS DISTINCT FROM 'Approved' THEN
    RAISE EXCEPTION 'Driver account must be Approved before accepting deliveries';
  END IF;

  -- Lock row to guarantee two drivers cannot accept simultaneously
  SELECT * INTO v_assignment
  FROM public.delivery_assignments
  WHERE id = p_assignment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery assignment not found';
  END IF;

  IF v_assignment.status <> 'pending_acceptance' OR (v_assignment.driver_id IS NOT NULL AND v_assignment.driver_id <> v_driver_id) THEN
    RAISE EXCEPTION 'Order has already been claimed by another delivery partner';
  END IF;

  UPDATE public.delivery_assignments
  SET driver_id = v_driver_id,
      status = 'assigned',
      accepted_at = NOW()
  WHERE id = p_assignment_id
  RETURNING * INTO v_assignment;

  -- Sync back to existing orders table if present
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='orders') THEN
    EXECUTE 'UPDATE public.orders SET assigned_driver_id = $1, delivery_status = $2 WHERE id = $3::text'
      USING v_driver_id, 'assigned', v_assignment.order_id;
  END IF;

  INSERT INTO public.delivery_events (assignment_id, order_id, actor_id, actor_role, previous_status, new_status, latitude, longitude, notes)
  VALUES (v_assignment.id, v_assignment.order_id, v_driver_id, 'driver', 'pending_acceptance', 'assigned', p_lat, p_lng, 'Driver accepted delivery offer');

  RETURN v_assignment;
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_delivery_status(
  p_assignment_id UUID,
  p_next_status TEXT,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.delivery_assignments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_driver_id UUID := auth.uid();
  v_assignment public.delivery_assignments;
  v_prev_status TEXT;
  v_is_night BOOLEAN;
  v_night_bonus NUMERIC(10,2) := 0;
  v_base_pay NUMERIC(10,2);
BEGIN
  IF v_driver_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_assignment
  FROM public.delivery_assignments
  WHERE id = p_assignment_id AND driver_id = v_driver_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assignment not found or unauthorized';
  END IF;

  v_prev_status := v_assignment.status;

  -- Strict server-side state machine validation
  IF NOT (
    (v_prev_status = 'assigned' AND p_next_status IN ('arrived_at_store', 'cancelled')) OR
    (v_prev_status = 'arrived_at_store' AND p_next_status IN ('picked_up', 'cancelled')) OR
    (v_prev_status = 'picked_up' AND p_next_status IN ('in_transit', 'delivered')) OR
    (v_prev_status = 'in_transit' AND p_next_status = 'delivered')
  ) THEN
    RAISE EXCEPTION 'Invalid delivery transition from % to %', v_prev_status, p_next_status;
  END IF;

  UPDATE public.delivery_assignments
  SET status = p_next_status,
      arrived_store_at = CASE WHEN p_next_status = 'arrived_at_store' THEN NOW() ELSE arrived_store_at END,
      picked_up_at = CASE WHEN p_next_status = 'picked_up' THEN NOW() ELSE picked_up_at END,
      started_delivery_at = CASE WHEN p_next_status = 'in_transit' THEN NOW() ELSE started_delivery_at END,
      delivered_at = CASE WHEN p_next_status = 'delivered' THEN NOW() ELSE delivered_at END,
      cancelled_at = CASE WHEN p_next_status = 'cancelled' THEN NOW() ELSE cancelled_at END,
      cancellation_reason = CASE WHEN p_next_status = 'cancelled' THEN COALESCE(p_notes, 'Driver cancelled') ELSE cancellation_reason END
  WHERE id = p_assignment_id
  RETURNING * INTO v_assignment;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='orders') THEN
    EXECUTE 'UPDATE public.orders SET delivery_status = $1 WHERE id = $2::text'
      USING p_next_status, v_assignment.order_id;
  END IF;

  INSERT INTO public.delivery_events (assignment_id, order_id, actor_id, actor_role, previous_status, new_status, latitude, longitude, notes)
  VALUES (v_assignment.id, v_assignment.order_id, v_driver_id, 'driver', v_prev_status, p_next_status, p_lat, p_lng, p_notes);

  -- Record server-computed earnings when delivered (never trusting frontend amounts)
  IF p_next_status = 'delivered' THEN
    v_is_night := (EXTRACT(HOUR FROM NOW()) >= 22 OR EXTRACT(HOUR FROM NOW()) < 6);
    IF v_is_night THEN
      SELECT COALESCE(MAX(amount), 25) INTO v_night_bonus
      FROM public.driver_incentive_rules
      WHERE rule_type = 'night_bonus' AND is_active = TRUE;
    END IF;
    v_base_pay := GREATEST(v_assignment.delivery_fee, 30);

    INSERT INTO public.driver_earnings (driver_id, assignment_id, order_id, base_pay, distance_pay, night_bonus, earning_status)
    VALUES (v_driver_id, v_assignment.id, v_assignment.order_id, v_base_pay, ROUND((v_assignment.distance_km * 8)::numeric, 2), v_night_bonus, 'settled');

    UPDATE public.driver_profiles
    SET total_deliveries = total_deliveries + 1
    WHERE id = v_driver_id;

    INSERT INTO public.driver_notifications (driver_id, category, title, message)
    VALUES (v_driver_id, 'payment', 'Delivery Completed', 'Earnings for order #' || LEFT(v_assignment.order_id::text, 8) || ' have been credited.');
  END IF;

  RETURN v_assignment;
END;
$$;

-- ----------------------------------------------------------------------------
-- 15. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_gps_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_incentive_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_emergency_incidents ENABLE ROW LEVEL SECURITY;

-- Helper: Check if authenticated user has admin role in JWT or profiles
CREATE OR REPLACE FUNCTION public.is_zaplocal_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', FALSE);
$$;

-- driver_profiles: drivers read/insert/update own profile (cannot self-approve account_status)
CREATE POLICY "Drivers read own profile" ON public.driver_profiles
  FOR SELECT USING (auth.uid() = id OR public.is_zaplocal_admin());

CREATE POLICY "Drivers insert own profile" ON public.driver_profiles
  FOR INSERT WITH CHECK (auth.uid() = id AND account_status = 'Pending verification');

CREATE POLICY "Drivers update own non-privileged fields" ON public.driver_profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_zaplocal_admin())
  WITH CHECK (
    public.is_zaplocal_admin() OR (
      auth.uid() = id AND
      account_status = (SELECT dp.account_status FROM public.driver_profiles dp WHERE dp.id = auth.uid())
    )
  );

-- driver_documents: strictly owner/driver + admin
CREATE POLICY "Drivers manage own documents" ON public.driver_documents
  FOR ALL USING (auth.uid() = driver_id OR public.is_zaplocal_admin())
  WITH CHECK (auth.uid() = driver_id OR public.is_zaplocal_admin());

-- driver_availability
CREATE POLICY "Drivers manage own availability" ON public.driver_availability
  FOR ALL USING (auth.uid() = driver_id OR public.is_zaplocal_admin())
  WITH CHECK (auth.uid() = driver_id OR public.is_zaplocal_admin());

-- driver_gps_logs: drivers insert own locations; drivers & admins read
CREATE POLICY "Drivers log own GPS locations" ON public.driver_gps_logs
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = driver_id);

CREATE POLICY "Drivers read own GPS history" ON public.driver_gps_logs
  FOR SELECT TO authenticated USING ((select auth.uid()) = driver_id OR public.is_zaplocal_admin());

-- delivery_assignments: approved drivers can view open pending offers OR their own assigned deliveries
CREATE POLICY "Drivers read open offers or own assignments" ON public.delivery_assignments
  FOR SELECT USING (
    public.is_zaplocal_admin()
    OR driver_id = auth.uid()
    OR (
      status = 'pending_acceptance'
      AND driver_id IS NULL
      AND EXISTS (SELECT 1 FROM public.driver_profiles dp WHERE dp.id = auth.uid() AND dp.account_status = 'Approved')
    )
  );

-- delivery_events: read own assignment events
CREATE POLICY "Drivers read own delivery events" ON public.delivery_events
  FOR SELECT USING (
    public.is_zaplocal_admin()
    OR EXISTS (SELECT 1 FROM public.delivery_assignments da WHERE da.id = assignment_id AND da.driver_id = auth.uid())
  );

-- driver_incentive_rules: readable by authenticated drivers
CREATE POLICY "Authenticated drivers read incentive rules" ON public.driver_incentive_rules
  FOR SELECT TO authenticated USING (TRUE);

-- driver_earnings: read-only for drivers (writes come from server/SECURITY DEFINER functions)
CREATE POLICY "Drivers read own earnings" ON public.driver_earnings
  FOR SELECT USING (auth.uid() = driver_id OR public.is_zaplocal_admin());

-- driver_payouts: drivers read own payouts; insert only via Edge Function or pending requested state
CREATE POLICY "Drivers read own payouts" ON public.driver_payouts
  FOR SELECT USING (auth.uid() = driver_id OR public.is_zaplocal_admin());

-- driver_notifications
CREATE POLICY "Drivers read and mark own notifications" ON public.driver_notifications
  FOR SELECT USING (auth.uid() = driver_id);

CREATE POLICY "Drivers update own notifications read status" ON public.driver_notifications
  FOR UPDATE USING (auth.uid() = driver_id) WITH CHECK (auth.uid() = driver_id);

-- support tickets & messages
CREATE POLICY "Drivers manage own support tickets" ON public.driver_support_tickets
  FOR ALL USING (auth.uid() = driver_id OR public.is_zaplocal_admin())
  WITH CHECK (auth.uid() = driver_id OR public.is_zaplocal_admin());

CREATE POLICY "Drivers read and send messages on own tickets" ON public.driver_support_messages
  FOR ALL USING (
    public.is_zaplocal_admin()
    OR EXISTS (SELECT 1 FROM public.driver_support_tickets t WHERE t.id = ticket_id AND t.driver_id = auth.uid())
  )
  WITH CHECK (
    public.is_zaplocal_admin()
    OR EXISTS (SELECT 1 FROM public.driver_support_tickets t WHERE t.id = ticket_id AND t.driver_id = auth.uid())
  );

-- emergency incidents
CREATE POLICY "Drivers report and read own emergency incidents" ON public.driver_emergency_incidents
  FOR ALL USING (auth.uid() = driver_id OR public.is_zaplocal_admin())
  WITH CHECK (auth.uid() = driver_id OR public.is_zaplocal_admin());

-- ----------------------------------------------------------------------------
-- 16. STORAGE BUCKETS (Profile avatars & verification documents)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('driver-documents', 'driver-documents', FALSE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('driver-avatars', 'driver-avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
CREATE POLICY "Drivers upload own documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'driver-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Drivers view own documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'driver-documents' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_zaplocal_admin()));

CREATE POLICY "Drivers upload own avatars" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'driver-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ----------------------------------------------------------------------------
-- 17. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_assignments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_availability;
ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_support_messages;

-- Seed default configurable incentive rules (safe idempotent insert)
INSERT INTO public.driver_incentive_rules (rule_name, rule_type, amount, multiplier, min_deliveries, start_hour, end_hour, description)
SELECT 'Night Owl Shift Bonus (10 PM - 6 AM)', 'night_bonus', 25.00, 1.25, 0, 22, 6, 'Extra per-delivery bonus for 24/7 night shift partners.'
WHERE NOT EXISTS (SELECT 1 FROM public.driver_incentive_rules WHERE rule_type = 'night_bonus');

INSERT INTO public.driver_incentive_rules (rule_name, rule_type, amount, multiplier, min_deliveries, start_hour, end_hour, description)
SELECT 'Weekend 15-Order Streak', 'milestone_challenge', 250.00, 1.00, 15, 0, 23, 'Complete 15 verified deliveries within the weekly cycle.'
WHERE NOT EXISTS (SELECT 1 FROM public.driver_incentive_rules WHERE rule_type = 'milestone_challenge');
