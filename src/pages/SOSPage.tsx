import React, { useState } from 'react';
import { ShieldAlert, PhoneCall, MapPin, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDriverData } from '../context/DriverDataContext';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { DriverEmergencyIncident } from '../types/driver';

export const SOSPage: React.FC = () => {
  const { profile } = useAuth();
  const { currentLocation, incidents, triggerEmergencyIncident } = useDriverData();
  const { showToast } = useToast();

  const [incidentType, setIncidentType] = useState<DriverEmergencyIncident['incident_type']>('accident');
  const [description, setDescription] = useState('');
  const [confirmSOS, setConfirmSOS] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleTriggerSOS = async () => {
    setSubmitting(true);
    try {
      await triggerEmergencyIncident({
        incidentType: 'sos',
        description: 'Immediate SOS emergency alert triggered from driver portal',
      });
      setConfirmSOS(false);
    } catch (err) {
      showToast('SOS Error', err instanceof Error ? err.message : 'Unable to log SOS incident.', 'error');
      setConfirmSOS(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await triggerEmergencyIncident({ incidentType, description });
      setDescription('');
    } catch (err) {
      showToast('Report Failed', err instanceof Error ? err.message : 'Could not log incident.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SOS Activation Card */}
      <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-red-950 dark:text-red-100">
                Emergency SOS &amp; Shift Safety
              </h1>
              <p className="mt-1 text-sm text-red-900 dark:text-red-200 max-w-2xl">
                Activating SOS records your latest GPS coordinates for authorized Zaplocal support personnel and prepares your emergency contact alert.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSOS(true)}
            className="min-h-[48px] rounded-xl bg-red-700 hover:bg-red-800 px-6 text-sm font-bold text-white shadow-sm cursor-pointer shrink-0"
          >
            Trigger SOS Alert
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-white dark:bg-[#171426] border border-red-200 dark:border-red-900/60 p-4">
            <p className="font-semibold text-slate-500">Emergency Contact on File</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {profile?.emergency_contact_name || 'Not configured'}
            </p>
            {profile?.emergency_contact_phone && (
              <a
                href={`tel:${profile.emergency_contact_phone}`}
                className="mt-2 inline-flex items-center gap-1.5 font-mono font-semibold text-red-700 dark:text-red-400"
              >
                <PhoneCall className="h-3.5 w-3.5" /> {profile.emergency_contact_phone}
              </a>
            )}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#171426] border border-red-200 dark:border-red-900/60 p-4">
            <p className="font-semibold text-slate-500">Last Available GPS Location</p>
            <p className="mt-1 font-mono-num text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-red-600" />
              {currentLocation
                ? `${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`
                : 'No active GPS fix'}
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#171426] border border-red-200 dark:border-red-900/60 p-4">
            <p className="font-semibold text-slate-500">Emergency Helplines</p>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
              National: 112 · Police: 100 · Ambulance: 108
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Note: Local emergency services are not automatically dialed by this web portal. Call 112 directly in immediate danger.
            </p>
          </div>
        </div>
      </div>

      {/* Incident Report Form & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleReportSubmit(e)}
          className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Report Safety or Route Incident
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Incident Type</label>
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value as DriverEmergencyIncident['incident_type'])}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 text-sm"
            >
              <option value="accident">Report an Accident</option>
              <option value="customer_issue">Report Customer Issue</option>
              <option value="store_issue">Report Store Issue</option>
              <option value="unsafe_location">Report Unsafe Delivery Location</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Incident Description</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened and whether you need delivery reassignment..."
              className="w-full rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-slate-900 dark:bg-purple-700 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Logging Incident...' : 'Submit Safety Report'}
          </button>
        </form>

        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Logged Safety Incidents
          </h2>
          {incidents.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              No safety incidents logged on your account.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {incidents.map((inc) => (
                <li
                  key={inc.id}
                  className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-red-700 dark:text-red-400 inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" /> {inc.incident_type.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-slate-500">
                      {new Date(inc.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{inc.description}</p>
                  <p className="text-slate-500">Status: {inc.status}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmSOS}
        title="Confirm SOS Emergency Alert"
        description="This logs a high-priority SOS incident with your last known GPS coordinates for Zaplocal support personnel. Please also dial 112 directly if you require immediate police or medical response."
        confirmLabel="Confirm SOS Alert"
        variant="danger"
        loading={submitting}
        onConfirm={() => void handleTriggerSOS()}
        onCancel={() => setConfirmSOS(false)}
      />
    </div>
  );
};
