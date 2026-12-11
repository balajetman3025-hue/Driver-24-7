import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import type {
  AvailabilityMode,
  DeliveryAssignment,
  DeliveryEvent,
  DriverAvailability,
  DriverEarning,
  DriverEmergencyIncident,
  DriverLocationPoint,
  DriverNotification,
  DriverPayout,
  DriverSupportMessage,
  DriverSupportTicket,
  IncentiveRule,
  PreferredHourWindow,
} from '../types/driver';

const NIGHT_MODE_KEY = 'zaplocal_driver_night_mode';

const DEFAULT_PREFERRED_HOURS: PreferredHourWindow[] = [
  { day: 'Mon', start: '09:00', end: '21:00', enabled: true },
  { day: 'Tue', start: '09:00', end: '21:00', enabled: true },
  { day: 'Wed', start: '09:00', end: '21:00', enabled: true },
  { day: 'Thu', start: '09:00', end: '21:00', enabled: true },
  { day: 'Fri', start: '09:00', end: '23:00', enabled: true },
  { day: 'Sat', start: '10:00', end: '23:59', enabled: true },
  { day: 'Sun', start: '10:00', end: '22:00', enabled: false },
];

interface DriverDataContextValue {
  loadingData: boolean;
  nightMode: boolean;
  toggleNightMode: (next?: boolean) => void;
  availability: DriverAvailability | null;
  availableOrders: DeliveryAssignment[];
  activeAssignment: DeliveryAssignment | null;
  assignmentEvents: DeliveryEvent[];
  deliveryHistory: DeliveryAssignment[];
  earnings: DriverEarning[];
  payouts: DriverPayout[];
  incentiveRules: IncentiveRule[];
  notifications: DriverNotification[];
  unreadNotificationCount: number;
  tickets: DriverSupportTicket[];
  incidents: DriverEmergencyIncident[];
  currentLocation: DriverLocationPoint | null;
  gpsTrackingActive: boolean;
  gpsPermissionState: 'prompt' | 'granted' | 'denied' | 'unsupported';
  gpsError: string | null;
  browserPushEnabled: boolean;
  enableBrowserPush: () => Promise<void>;
  startGpsTracking: () => void;
  stopGpsTracking: () => void;
  refreshAllData: () => Promise<void>;
  setAvailabilityMode: (mode: AvailabilityMode) => Promise<void>;
  saveShiftPreferences: (autoAvail: boolean, hours: PreferredHourWindow[]) => Promise<void>;
  acceptOrder: (assignmentId: string) => Promise<void>;
  rejectOrder: (assignmentId: string, reason: string) => Promise<void>;
  transitionActiveOrder: (
    nextStatus: 'arrived_at_store' | 'picked_up' | 'in_transit' | 'delivered' | 'cancelled',
    notes?: string
  ) => Promise<void>;
  requestPayout: (amount: number, method: 'bank_transfer' | 'upi') => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  createSupportTicket: (payload: {
    category: DriverSupportTicket['category'];
    subject: string;
    description: string;
    assignmentId?: string | null;
  }) => Promise<void>;
  fetchTicketMessages: (ticketId: string) => Promise<DriverSupportMessage[]>;
  sendTicketMessage: (ticketId: string, body: string) => Promise<void>;
  triggerEmergencyIncident: (payload: {
    incidentType: DriverEmergencyIncident['incident_type'];
    description: string;
    assignmentId?: string | null;
  }) => Promise<void>;
}

const DriverDataContext = createContext<DriverDataContextValue | undefined>(undefined);

export const DriverDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [nightMode, setNightMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(NIGHT_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [loadingData, setLoadingData] = useState(false);
  const [availability, setAvailability] = useState<DriverAvailability | null>(null);
  const [availableOrders, setAvailableOrders] = useState<DeliveryAssignment[]>([]);
  const [activeAssignment, setActiveAssignment] = useState<DeliveryAssignment | null>(null);
  const [assignmentEvents, setAssignmentEvents] = useState<DeliveryEvent[]>([]);
  const [deliveryHistory, setDeliveryHistory] = useState<DeliveryAssignment[]>([]);
  const [earnings, setEarnings] = useState<DriverEarning[]>([]);
  const [payouts, setPayouts] = useState<DriverPayout[]>([]);
  const [incentiveRules, setIncentiveRules] = useState<IncentiveRule[]>([]);
  const [notifications, setNotifications] = useState<DriverNotification[]>([]);
  const [tickets, setTickets] = useState<DriverSupportTicket[]>([]);
  const [incidents, setIncidents] = useState<DriverEmergencyIncident[]>([]);

  const [currentLocation, setCurrentLocation] = useState<DriverLocationPoint | null>(null);
  const [gpsTrackingActive, setGpsTrackingActive] = useState(false);
  const [gpsPermissionState, setGpsPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [browserPushEnabled, setBrowserPushEnabled] = useState<boolean>(() => {
    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  });

  const watchIdRef = useRef<number | null>(null);
  const lastGpsUploadRef = useRef<number>(0);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (nightMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(NIGHT_MODE_KEY, String(nightMode));
    } catch {
      // ignore
    }
  }, [nightMode]);

  const toggleNightMode = useCallback((next?: boolean) => {
    setNightMode((prev) => (typeof next === 'boolean' ? next : !prev));
  }, []);

  const refreshAllData = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client || !user?.id) {
      setAvailability(null);
      setAvailableOrders([]);
      setActiveAssignment(null);
      setDeliveryHistory([]);
      setEarnings([]);
      setPayouts([]);
      setNotifications([]);
      setTickets([]);
      setIncidents([]);
      return;
    }

    setLoadingData(true);
    try {
      const [
        availRes,
        openOrdersRes,
        myOrdersRes,
        earningsRes,
        payoutsRes,
        rulesRes,
        notifRes,
        ticketsRes,
        incidentsRes,
      ] = await Promise.all([
        client.from('driver_availability').select('*').eq('driver_id', user.id).maybeSingle(),
        client
          .from('delivery_assignments')
          .select('*')
          .eq('status', 'pending_acceptance')
          .is('driver_id', null)
          .order('created_at', { ascending: false }),
        client
          .from('delivery_assignments')
          .select('*')
          .eq('driver_id', user.id)
          .order('created_at', { ascending: false })
          .limit(100),
        client
          .from('driver_earnings')
          .select('*')
          .eq('driver_id', user.id)
          .order('earned_at', { ascending: false })
          .limit(200),
        client
          .from('driver_payouts')
          .select('*')
          .eq('driver_id', user.id)
          .order('requested_at', { ascending: false })
          .limit(50),
        client.from('driver_incentive_rules').select('*').eq('is_active', true),
        client
          .from('driver_notifications')
          .select('*')
          .eq('driver_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        client
          .from('driver_support_tickets')
          .select('*')
          .eq('driver_id', user.id)
          .order('updated_at', { ascending: false }),
        client
          .from('driver_emergency_incidents')
          .select('*')
          .eq('driver_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (availRes.data) {
        setAvailability(availRes.data as DriverAvailability);
      } else {
        setAvailability({
          driver_id: user.id,
          is_online: false,
          availability_mode: 'offline',
          current_shift_started_at: null,
          break_started_at: null,
          auto_availability_enabled: false,
          preferred_hours: DEFAULT_PREFERRED_HOURS,
          last_heartbeat_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }

      setAvailableOrders((openOrdersRes.data as DeliveryAssignment[] | null) ?? []);

      const myOrders = (myOrdersRes.data as DeliveryAssignment[] | null) ?? [];
      const active =
        myOrders.find((o) =>
          ['assigned', 'arrived_at_store', 'picked_up', 'in_transit'].includes(o.status)
        ) ?? null;
      setActiveAssignment(active);
      setDeliveryHistory(
        myOrders.filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status))
      );

      if (active) {
        const { data: evData } = await client
          .from('delivery_events')
          .select('*')
          .eq('assignment_id', active.id)
          .order('created_at', { ascending: true });
        setAssignmentEvents((evData as DeliveryEvent[] | null) ?? []);
      } else {
        setAssignmentEvents([]);
      }

      setEarnings((earningsRes.data as DriverEarning[] | null) ?? []);
      setPayouts((payoutsRes.data as DriverPayout[] | null) ?? []);
      setIncentiveRules((rulesRes.data as IncentiveRule[] | null) ?? []);
      setNotifications((notifRes.data as DriverNotification[] | null) ?? []);
      setTickets((ticketsRes.data as DriverSupportTicket[] | null) ?? []);
      setIncidents((incidentsRes.data as DriverEmergencyIncident[] | null) ?? []);
    } finally {
      setLoadingData(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void refreshAllData();
  }, [refreshAllData]);

  // Real-time Supabase subscriptions for live order offers and notifications
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !user?.id) return;

    const channel = client
      .channel(`zaplocal-driver-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'delivery_assignments' },
        (payload) => {
          void refreshAllData();
          if (payload.eventType === 'INSERT') {
            const row = payload.new as DeliveryAssignment;
            if (row.status === 'pending_acceptance') {
              showToast('New Delivery Offer', `${row.pickup_store_name} · ${row.distance_km} km`, 'info');
              if (browserPushEnabled && document.hidden) {
                new Notification('New Zaplocal Delivery Offer', {
                  body: `${row.pickup_store_name} -> ${row.delivery_address}`,
                  icon: '/pwa-192x192.png',
                });
              }
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'driver_notifications',
          filter: `driver_id=eq.${user.id}`,
        },
        (payload) => {
          const notif = payload.new as DriverNotification;
          setNotifications((prev) => [notif, ...prev]);
          showToast(notif.title, notif.message, notif.category === 'sos' ? 'error' : 'info');
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [browserPushEnabled, refreshAllData, showToast, user?.id]);

  // Privacy-first Browser Geolocation tracking: active ONLY when working online or on an active delivery
  const stopGpsTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsTrackingActive(false);
  }, []);

  const startGpsTracking = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsPermissionState('unsupported');
      setGpsError('Geolocation is not supported by this browser.');
      return;
    }

    if (watchIdRef.current !== null) return;

    setGpsError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        setGpsPermissionState('granted');
        setGpsTrackingActive(true);
        const point: DriverLocationPoint = {
          driver_id: user?.id ?? 'anonymous',
          assignment_id: activeAssignment?.id ?? null,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          heading: pos.coords.heading,
          speed_mps: pos.coords.speed,
          accuracy_meters: pos.coords.accuracy,
          recorded_at: new Date().toISOString(),
        };
        setCurrentLocation(point);

        // Throttle Supabase location writes to once every 10 seconds while online
        const now = Date.now();
        const client = getSupabaseClient();
        if (client && user?.id && now - lastGpsUploadRef.current > 10000) {
          lastGpsUploadRef.current = now;
          await client.from('driver_locations').insert({
            driver_id: user.id,
            assignment_id: activeAssignment?.id ?? null,
            latitude: point.latitude,
            longitude: point.longitude,
            heading: point.heading,
            speed_mps: point.speed_mps,
            accuracy_meters: point.accuracy_meters,
          });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsPermissionState('denied');
          setGpsError('Location permission denied. Enable GPS in browser settings for live routing.');
        } else {
          setGpsError(err.message);
        }
        setGpsTrackingActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }, [activeAssignment?.id, user?.id]);

  // Automatically halt GPS tracking whenever driver goes offline
  useEffect(() => {
    const shouldTrack = Boolean(availability?.is_online || activeAssignment);
    if (!shouldTrack) {
      stopGpsTracking();
    }
    return () => {
      if (!shouldTrack) stopGpsTracking();
    };
  }, [activeAssignment, availability?.is_online, stopGpsTracking]);

  useEffect(() => {
    return () => stopGpsTracking();
  }, [stopGpsTracking]);

  const enableBrowserPush = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Unsupported', 'Browser push notifications are not supported on this device.', 'warning');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPushEnabled(perm === 'granted');
    if (perm === 'granted') {
      showToast('Push Notifications Enabled', 'You will receive alerts for incoming delivery requests.', 'success');
    } else {
      showToast('Permission Declined', 'Notifications remain disabled in browser settings.', 'warning');
    }
  };

  const setAvailabilityMode = async (mode: AvailabilityMode) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required.');
    if (mode !== 'offline' && mode !== 'break' && profile?.account_status !== 'Approved') {
      throw new Error('Your driver profile must be Approved before going online.');
    }

    const isOnline = mode === 'online' || mode === 'night_shift';
    const now = new Date().toISOString();

    const { data, error } = await client
      .from('driver_availability')
      .upsert({
        driver_id: user.id,
        is_online: isOnline,
        availability_mode: mode,
        current_shift_started_at: isOnline ? availability?.current_shift_started_at ?? now : null,
        break_started_at: mode === 'break' ? now : null,
        last_heartbeat_at: now,
      })
      .select()
      .single();

    if (error) throw error;
    setAvailability(data as DriverAvailability);

    if (mode === 'night_shift') {
      toggleNightMode(true);
    }
    if (isOnline) {
      startGpsTracking();
    } else {
      stopGpsTracking();
    }
  };

  const saveShiftPreferences = async (autoAvail: boolean, hours: PreferredHourWindow[]) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required.');

    const { data, error } = await client
      .from('driver_availability')
      .upsert({
        driver_id: user.id,
        auto_availability_enabled: autoAvail,
        preferred_hours: hours,
      })
      .select()
      .single();

    if (error) throw error;
    setAvailability(data as DriverAvailability);
  };

  const acceptOrder = async (assignmentId: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');

    // Atomic database lock via SECURITY DEFINER RPC (prevents two drivers accepting same order)
    const { error } = await client.rpc('accept_delivery_assignment', {
      p_assignment_id: assignmentId,
      p_lat: currentLocation?.latitude ?? null,
      p_lng: currentLocation?.longitude ?? null,
    });

    if (error) throw new Error(error.message);
    await refreshAllData();
    showToast('Order Accepted', 'Proceed to the pickup store to collect the package.', 'success');
  };

  const rejectOrder = async (assignmentId: string, reason: string) => {
    setAvailableOrders((prev) => prev.filter((o) => o.id !== assignmentId));
    const client = getSupabaseClient();
    if (client && user?.id) {
      await client.from('driver_notifications').insert({
        driver_id: user.id,
        category: 'order_cancelled',
        title: 'Offer Declined',
        message: `Skipped assignment (${reason || 'Driver declined'}).`,
      });
    }
  };

  const transitionActiveOrder = async (
    nextStatus: 'arrived_at_store' | 'picked_up' | 'in_transit' | 'delivered' | 'cancelled',
    notes?: string
  ) => {
    const client = getSupabaseClient();
    if (!client || !activeAssignment) throw new Error('No active delivery found.');

    const { error } = await client.rpc('transition_delivery_status', {
      p_assignment_id: activeAssignment.id,
      p_next_status: nextStatus,
      p_lat: currentLocation?.latitude ?? null,
      p_lng: currentLocation?.longitude ?? null,
      p_notes: notes ?? null,
    });

    if (error) throw new Error(error.message);
    await refreshAllData();
    if (nextStatus === 'delivered') {
      showToast('Delivery Completed', 'Earnings settled to your driver ledger.', 'success');
    } else {
      showToast('Status Updated', `Delivery marked as ${nextStatus.replace(/_/g, ' ')}.`, 'success');
    }
  };

  const requestPayout = async (amount: number, method: 'bank_transfer' | 'upi') => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');

    const { data, error } = await client.functions.invoke('driver-payout-request', {
      body: { amount, payoutMethod: method },
    });

    if (error) throw new Error(error.message || 'Payout Edge Function unavailable.');
    if (data?.error) throw new Error(data.error);

    await refreshAllData();
    showToast('Withdrawal Requested', 'Your payout request has been queued for verification.', 'success');
  };

  const markNotificationRead = async (id: string) => {
    const client = getSupabaseClient();
    if (!client) return;
    await client.from('driver_notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    const client = getSupabaseClient();
    if (!client || !user?.id) return;
    await client
      .from('driver_notifications')
      .update({ is_read: true })
      .eq('driver_id', user.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const createSupportTicket = async (payload: {
    category: DriverSupportTicket['category'];
    subject: string;
    description: string;
    assignmentId?: string | null;
  }) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required.');

    const { data: ticket, error } = await client
      .from('driver_support_tickets')
      .insert({
        driver_id: user.id,
        assignment_id: payload.assignmentId ?? null,
        category: payload.category,
        subject: payload.subject.trim(),
        description: payload.description.trim(),
        status: 'Open',
      })
      .select()
      .single();

    if (error) throw error;
    await client.from('driver_support_messages').insert({
      ticket_id: ticket.id,
      sender_id: user.id,
      sender_role: 'driver',
      body: payload.description.trim(),
    });

    await refreshAllData();
    showToast('Ticket Opened', 'Cafe 24/7 Driver Support has received your request.', 'success');
  };

  const fetchTicketMessages = async (ticketId: string): Promise<DriverSupportMessage[]> => {
    const client = getSupabaseClient();
    if (!client) return [];
    const { data, error } = await client
      .from('driver_support_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data as DriverSupportMessage[] | null) ?? [];
  };

  const sendTicketMessage = async (ticketId: string, body: string) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required.');
    const { error } = await client.from('driver_support_messages').insert({
      ticket_id: ticketId,
      sender_id: user.id,
      sender_role: 'driver',
      body: body.trim(),
    });
    if (error) throw error;
  };

  const triggerEmergencyIncident = async (payload: {
    incidentType: DriverEmergencyIncident['incident_type'];
    description: string;
    assignmentId?: string | null;
  }) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required.');

    const { error } = await client.from('driver_emergency_incidents').insert({
      driver_id: user.id,
      assignment_id: payload.assignmentId ?? activeAssignment?.id ?? null,
      incident_type: payload.incidentType,
      description: payload.description.trim(),
      latitude: currentLocation?.latitude ?? null,
      longitude: currentLocation?.longitude ?? null,
      emergency_contact_notified: false,
      status: 'active',
    });

    if (error) throw error;
    await refreshAllData();
    showToast(
      'Safety Incident Recorded',
      'Last GPS coordinates logged for authorized support personnel.',
      'warning'
    );
  };

  const unreadNotificationCount = notifications.filter((n) => !n.is_read).length;

  return (
    <DriverDataContext.Provider
      value={{
        loadingData,
        nightMode,
        toggleNightMode,
        availability,
        availableOrders,
        activeAssignment,
        assignmentEvents,
        deliveryHistory,
        earnings,
        payouts,
        incentiveRules,
        notifications,
        unreadNotificationCount,
        tickets,
        incidents,
        currentLocation,
        gpsTrackingActive,
        gpsPermissionState,
        gpsError,
        browserPushEnabled,
        enableBrowserPush,
        startGpsTracking,
        stopGpsTracking,
        refreshAllData,
        setAvailabilityMode,
        saveShiftPreferences,
        acceptOrder,
        rejectOrder,
        transitionActiveOrder,
        requestPayout,
        markNotificationRead,
        markAllNotificationsRead,
        createSupportTicket,
        fetchTicketMessages,
        sendTicketMessage,
        triggerEmergencyIncident,
      }}
    >
      {children}
    </DriverDataContext.Provider>
  );
};

export function useDriverData() {
  const ctx = useContext(DriverDataContext);
  if (!ctx) throw new Error('useDriverData must be used within DriverDataProvider');
  return ctx;
}
