import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { VehicleType } from '../types/driver';

export const ProfilePage: React.FC = () => {
  const { profile, updateDriverProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Electric vehicle');
  const [vehicleReg, setVehicleReg] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setCity(profile.city || '');
      setAddress(profile.address || '');
      setVehicleType(profile.vehicle_type || 'Electric vehicle');
      setVehicleReg(profile.vehicle_reg_number || '');
      setEmergencyName(profile.emergency_contact_name || '');
      setEmergencyPhone(profile.emergency_contact_phone || '');
      setUpiId(profile.upi_id || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDriverProfile({
        full_name: fullName,
        city,
        address,
        vehicle_type: vehicleType,
        vehicle_reg_number: vehicleReg,
        emergency_contact_name: emergencyName,
        emergency_contact_phone: emergencyPhone,
        upi_id: upiId,
      });
      showToast('Profile Saved', 'Driver profile updated in Supabase.', 'success');
    } catch (err) {
      showToast('Update Failed', err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Driver Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Keep your vehicle, emergency contact, and payout UPI information accurate.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Vehicle Type</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value as VehicleType)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3 text-sm"
            >
              <option value="Bicycle">Bicycle</option>
              <option value="Motorcycle">Motorcycle</option>
              <option value="Scooter">Scooter</option>
              <option value="Electric vehicle">Electric vehicle</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Vehicle Registration</label>
            <input
              type="text"
              value={vehicleReg}
              onChange={(e) => setVehicleReg(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Emergency Contact Name</label>
            <input
              type="text"
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Emergency Contact Phone</label>
            <input
              type="tel"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || !profile}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </form>
    </div>
  );
};
