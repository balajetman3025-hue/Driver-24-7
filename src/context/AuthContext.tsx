import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  inspectSupabaseSchema,
} from '../lib/supabase';
import { exchangeDriverSupabaseToken, setDriverApiToken } from '../lib/api';
import type {
  DriverDocument,
  DriverProfile,
  DocumentType,
  SchemaInspectionResult,
  VehicleType,
} from '../types/driver';

export interface DriverRegistrationPayload {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  address: string;
  city: string;
  vehicleType: VehicleType;
  vehicleRegNumber: string;
  drivingLicenceNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfscOrRouting: string;
  upiId: string;
  avatarFile?: File | null;
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: DriverProfile | null;
  documents: DriverDocument[];
  schemaStatus: SchemaInspectionResult | null;
  refreshSchemaStatus: () => Promise<SchemaInspectionResult>;
  refreshProfile: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendMobileOtp: (mobile: string) => Promise<void>;
  verifyMobileOtp: (mobile: string, token: string) => Promise<void>;
  registerDriver: (payload: DriverRegistrationPayload) => Promise<{ needsEmailConfirmation: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;
  updateDriverProfile: (patch: Partial<DriverProfile>) => Promise<void>;
  uploadVerificationDocument: (docType: DocumentType, file: File, docNumber?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [configured, setConfigured] = useState<boolean>(isSupabaseConfigured());
  const [loading, setLoading] = useState<boolean>(true);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [documents, setDocuments] = useState<DriverDocument[]>([]);
  const [schemaStatus, setSchemaStatus] = useState<SchemaInspectionResult | null>(null);

  const refreshSchemaStatus = useCallback(async () => {
    setConfigured(isSupabaseConfigured());
    const result = await inspectSupabaseSchema();
    setSchemaStatus(result);
    return result;
  }, []);

  const fetchDriverRecords = useCallback(async (uid: string) => {
    const client = getSupabaseClient();
    if (!client) return;

    const [{ data: profileData }, { data: docsData }] = await Promise.all([
      client.from('driver_profiles').select('*').eq('id', uid).maybeSingle(),
      client.from('driver_documents').select('*').eq('driver_id', uid),
    ]);

    setProfile((profileData as DriverProfile | null) ?? null);
    setDocuments((docsData as DriverDocument[] | null) ?? []);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await fetchDriverRecords(user.id);
    }
  }, [fetchDriverRecords, user?.id]);

  useEffect(() => {
    const client = getSupabaseClient();
    setConfigured(Boolean(client));
    void refreshSchemaStatus();

    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;
    client.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      if (data.session?.access_token) {
        void exchangeDriverSupabaseToken(data.session.access_token);
      }
      if (data.session?.user?.id) {
        await fetchDriverRecords(data.session.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = client.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.access_token) {
        void exchangeDriverSupabaseToken(nextSession.access_token);
      }
      if (nextSession?.user?.id) {
        await fetchDriverRecords(nextSession.user.id);
      } else {
        setDriverApiToken(null);
        setProfile(null);
        setDocuments([]);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchDriverRecords, refreshSchemaStatus]);

  const signInWithEmail = async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured. Connect your Zaplocal project first.');
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  };

  const sendMobileOtp = async (mobile: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { error } = await client.auth.signInWithOtp({ phone: mobile.trim() });
    if (error) throw error;
  };

  const verifyMobileOtp = async (mobile: string, token: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { error } = await client.auth.verifyOtp({
      phone: mobile.trim(),
      token: token.trim(),
      type: 'sms',
    });
    if (error) throw error;
  };

  const registerDriver = async (payload: DriverRegistrationPayload) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured. Connect your Zaplocal project first.');

    const { data, error } = await client.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        emailRedirectTo: `${window.location.origin}/verification`,
        data: {
          role: 'driver',
          full_name: payload.fullName.trim(),
          mobile_number: payload.mobileNumber.trim(),
        },
      },
    });

    if (error) throw error;
    const uid = data.user?.id;
    if (!uid) throw new Error('Registration did not return a user ID.');

    let avatarUrl: string | null = null;
    if (payload.avatarFile && data.session) {
      const ext = payload.avatarFile.name.split('.').pop() || 'jpg';
      const path = `${uid}/avatar_${Date.now()}.${ext}`;
      const { error: uploadErr } = await client.storage
        .from('driver-avatars')
        .upload(path, payload.avatarFile, { upsert: true });
      if (!uploadErr) {
        const { data: pubUrl } = client.storage.from('driver-avatars').getPublicUrl(path);
        avatarUrl = pubUrl.publicUrl;
      }
    }

    const last4 = payload.bankAccountNumber.trim().slice(-4);
    if (data.session) {
      const { error: profileErr } = await client.from('driver_profiles').upsert({
        id: uid,
        full_name: payload.fullName.trim(),
        mobile_number: payload.mobileNumber.trim(),
        email: payload.email.trim(),
        avatar_url: avatarUrl,
        address: payload.address.trim(),
        city: payload.city.trim(),
        vehicle_type: payload.vehicleType,
        vehicle_reg_number: payload.vehicleRegNumber.trim().toUpperCase(),
        driving_licence_number: payload.drivingLicenceNumber.trim().toUpperCase(),
        emergency_contact_name: payload.emergencyContactName.trim(),
        emergency_contact_phone: payload.emergencyContactPhone.trim(),
        bank_account_holder: payload.bankAccountHolder.trim(),
        bank_account_last4: last4,
        bank_ifsc_or_routing: payload.bankIfscOrRouting.trim().toUpperCase(),
        upi_id: payload.upiId.trim(),
        account_status: 'Pending verification',
      });

      if (profileErr) throw profileErr;

      await client.from('driver_availability').upsert({
        driver_id: uid,
        is_online: false,
        availability_mode: 'offline',
      });

      await fetchDriverRecords(uid);
    }

    return { needsEmailConfirmation: !data.session };
  };

  const sendPasswordReset = async (email: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
  };

  const resendVerificationEmail = async (email: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase is not configured.');
    const { error } = await client.auth.resend({
      type: 'signup',
      email: email.trim(),
    });
    if (error) throw error;
  };

  const updateDriverProfile = async (patch: Partial<DriverProfile>) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('You must be signed in to update your profile.');

    // Never allow client to mutate account_status
    const safePatch = { ...patch };
    delete safePatch.account_status;
    delete safePatch.id;

    const { error } = await client
      .from('driver_profiles')
      .update(safePatch)
      .eq('id', user.id);

    if (error) throw error;
    await fetchDriverRecords(user.id);
  };

  const uploadVerificationDocument = async (
    docType: DocumentType,
    file: File,
    docNumber?: string
  ) => {
    const client = getSupabaseClient();
    if (!client || !user?.id) throw new Error('Sign in required to upload documents.');

    const ext = file.name.split('.').pop() || 'jpg';
    const storagePath = `${user.id}/${docType}_${Date.now()}.${ext}`;

    const { error: uploadErr } = await client.storage
      .from('driver-documents')
      .upload(storagePath, file, { upsert: true });

    if (uploadErr) throw uploadErr;

    const { error: dbErr } = await client.from('driver_documents').upsert(
      {
        driver_id: user.id,
        doc_type: docType,
        storage_path: storagePath,
        document_number: docNumber?.trim() || null,
        verification_status: 'pending',
      },
      { onConflict: 'driver_id,doc_type' }
    );

    if (dbErr) throw dbErr;
    await fetchDriverRecords(user.id);
  };

  const signOut = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    if (user?.id) {
      await client
        .from('driver_availability')
        .update({ is_online: false, availability_mode: 'offline' })
        .eq('driver_id', user.id);
    }
    await client.auth.signOut();
    setDriverApiToken(null);
    setProfile(null);
    setDocuments([]);
  };

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        user,
        profile,
        documents,
        schemaStatus,
        refreshSchemaStatus,
        refreshProfile,
        signInWithEmail,
        sendMobileOtp,
        verifyMobileOtp,
        registerDriver,
        sendPasswordReset,
        resendVerificationEmail,
        updateDriverProfile,
        uploadVerificationDocument,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
