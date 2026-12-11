export type VehicleType =
  | 'Bicycle'
  | 'Motorcycle'
  | 'Scooter'
  | 'Electric vehicle'
  | 'Other';

export type DriverAccountStatus =
  | 'Pending verification'
  | 'Approved'
  | 'Rejected'
  | 'Suspended';

export type AvailabilityMode = 'offline' | 'online' | 'break' | 'night_shift';

export type AssignmentStatus =
  | 'pending_acceptance'
  | 'assigned'
  | 'arrived_at_store'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type DocumentType =
  | 'driving_licence_front'
  | 'driving_licence_back'
  | 'vehicle_rc'
  | 'government_id'
  | 'profile_photo'
  | 'insurance';

export interface PreferredHourWindow {
  day: string;
  start: string;
  end: string;
  enabled: boolean;
}

export interface DriverProfile {
  id: string;
  full_name: string;
  mobile_number: string;
  email: string;
  avatar_url: string | null;
  address: string;
  city: string;
  vehicle_type: VehicleType;
  vehicle_reg_number: string;
  driving_licence_number: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  bank_account_holder: string | null;
  bank_account_last4: string | null;
  bank_ifsc_or_routing: string | null;
  upi_id: string | null;
  account_status: DriverAccountStatus;
  rejection_reason: string | null;
  mobile_verified: boolean;
  email_verified: boolean;
  preferred_shift_start: string | null;
  preferred_shift_end: string | null;
  night_shift_opted_in: boolean;
  rating_avg: number;
  total_deliveries: number;
  created_at: string;
  updated_at: string;
}

export interface DriverDocument {
  id: string;
  driver_id: string;
  doc_type: DocumentType;
  storage_path: string;
  document_number: string | null;
  verification_status: 'pending' | 'approved' | 'rejected';
  reviewer_notes: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DriverAvailability {
  driver_id: string;
  is_online: boolean;
  availability_mode: AvailabilityMode;
  current_shift_started_at: string | null;
  break_started_at: string | null;
  auto_availability_enabled: boolean;
  preferred_hours: PreferredHourWindow[];
  last_heartbeat_at: string;
  updated_at: string;
}

export interface DriverLocationPoint {
  id?: string;
  driver_id: string;
  assignment_id?: string | null;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed_mps?: number | null;
  accuracy_meters?: number | null;
  recorded_at: string;
}

export interface DeliveryAssignment {
  id: string;
  order_id: string;
  store_id: string | null;
  driver_id: string | null;
  status: AssignmentStatus;
  pickup_store_name: string;
  pickup_address: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  customer_name: string;
  customer_phone_masked: string | null;
  delivery_address: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  distance_km: number;
  estimated_minutes: number;
  delivery_fee: number;
  payment_method: string;
  special_instructions: string;
  offer_expires_at: string | null;
  accepted_at: string | null;
  arrived_store_at: string | null;
  picked_up_at: string | null;
  started_delivery_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  customer_rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryEvent {
  id: string;
  assignment_id: string;
  order_id: string;
  actor_role: 'driver' | 'owner' | 'admin' | 'system';
  previous_status: string | null;
  new_status: string;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  created_at: string;
}

export interface IncentiveRule {
  id: string;
  rule_name: string;
  rule_type: 'base_rate' | 'distance_rate' | 'night_bonus' | 'peak_surge' | 'milestone_challenge';
  amount: number;
  multiplier: number;
  min_deliveries: number | null;
  start_hour: number | null;
  end_hour: number | null;
  is_active: boolean;
  description: string;
}

export interface DriverEarning {
  id: string;
  driver_id: string;
  assignment_id: string | null;
  order_id: string | null;
  base_pay: number;
  distance_pay: number;
  night_bonus: number;
  incentive_bonus: number;
  tip_amount: number;
  penalty_amount: number;
  adjustment_reason: string | null;
  total_amount: number;
  earning_status: 'pending' | 'settled' | 'paid_out' | 'disputed';
  earned_at: string;
}

export interface DriverPayout {
  id: string;
  driver_id: string;
  amount: number;
  payout_method: 'bank_transfer' | 'upi';
  destination_summary: string;
  payout_status: 'requested' | 'processing' | 'paid' | 'failed' | 'cancelled';
  transaction_id: string | null;
  failure_reason: string | null;
  requested_at: string;
  processed_at: string | null;
}

export interface DriverNotification {
  id: string;
  driver_id: string;
  category:
    | 'order_request'
    | 'order_cancelled'
    | 'pickup_confirmed'
    | 'location_update'
    | 'payment'
    | 'incentive'
    | 'owner_message'
    | 'verification'
    | 'sos';
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface DriverSupportTicket {
  id: string;
  driver_id: string;
  assignment_id: string | null;
  category:
    | 'delivery_dispute'
    | 'payment_complaint'
    | 'verification_help'
    | 'store_issue'
    | 'customer_issue'
    | 'app_issue'
    | 'other';
  subject: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
}

export interface DriverSupportMessage {
  id: string;
  ticket_id: string;
  sender_role: 'driver' | 'support' | 'system';
  body: string;
  created_at: string;
}

export interface DriverEmergencyIncident {
  id: string;
  driver_id: string;
  assignment_id: string | null;
  incident_type: 'sos' | 'accident' | 'customer_issue' | 'store_issue' | 'unsafe_location';
  description: string;
  latitude: number | null;
  longitude: number | null;
  emergency_contact_notified: boolean;
  status: 'active' | 'acknowledged' | 'resolved';
  created_at: string;
}

export interface SchemaInspectionResult {
  connected: boolean;
  projectUrl: string;
  existingTables: string[];
  ecosystemTablesPresent: Record<string, boolean>;
  driverTablesPresent: Record<string, boolean>;
  error?: string;
}
