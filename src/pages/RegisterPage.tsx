import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Upload, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';
import type { VehicleType } from '../types/driver';

const VEHICLE_OPTIONS: VehicleType[] = [
  'Bicycle',
  'Motorcycle',
  'Scooter',
  'Electric vehicle',
  'Other',
];

export const RegisterPage: React.FC = () => {
  const { configured, registerDriver, sendMobileOtp, verifyMobileOtp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Identity
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // Step 2: Vehicle & Compliance
  const [vehicleType, setVehicleType] = useState<VehicleType>('Electric vehicle');
  const [vehicleRegNumber, setVehicleRegNumber] = useState('');
  const [drivingLicenceNumber, setDrivingLicenceNumber] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Step 3: Bank/UPI & Mobile OTP
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfscOrRouting, setBankIfscOrRouting] = useState('');
  const [upiId, setUpiId] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);

  const handleSendOtp = async () => {
    if (!mobileNumber.trim()) {
      showToast('Mobile Required', 'Enter your mobile number with country code (e.g. +91...).', 'warning');
      return;
    }
    try {
      await sendMobileOtp(mobileNumber);
      setOtpSent(true);
      showToast('OTP Sent', 'Check SMS for your verification code.', 'success');
    } catch (err) {
      showToast('SMS OTP Notice', err instanceof Error ? err.message : 'Enable Phone Auth in Supabase Auth settings.', 'warning');
    }
  };

  const handleVerifyOtp = async () => {
    try {
      await verifyMobileOtp(mobileNumber, otpCode);
      setOtpVerified(true);
      showToast('Mobile Verified', 'Phone number verified via Supabase OTP.', 'success');
    } catch (err) {
      showToast('Verification Failed', err instanceof Error ? err.message : 'Invalid OTP code.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      showToast('Supabase Required', 'Connect your Zaplocal Supabase project below before registering.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerDriver({
        fullName,
        mobileNumber,
        email,
        password,
        address,
        city,
        vehicleType,
        vehicleRegNumber,
        drivingLicenceNumber,
        emergencyContactName,
        emergencyContactPhone,
        bankAccountHolder,
        bankAccountNumber,
        bankIfscOrRouting,
        upiId,
        avatarFile,
      });

      if (result.needsEmailConfirmation) {
        showToast(
          'Verify Your Email',
          'Check your inbox to confirm your email, then upload your verification documents.',
          'info'
        );
        navigate('/login');
      } else {
        showToast('Account Created', 'Next step: upload verification documents for admin approval.', 'success');
        navigate('/verification');
      }
    } catch (err) {
      showToast('Registration Error', err instanceof Error ? err.message : 'Could not complete registration.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6FB] dark:bg-[#0D0B16] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-purple-700">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <Link to="/login" className="text-sm font-semibold text-purple-700 dark:text-purple-300">
            Already registered? Sign In
          </Link>
        </div>

        {!configured && <SupabaseSetupCard compact />}

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E8E5F3] dark:border-[#2A2442]">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Driver Partner Registration
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Complete onboarding to join the 24/7 Zaplocal delivery network. Admin approval is required before accepting live orders.
              </p>
            </div>
            <div className="font-mono text-xs font-semibold text-purple-700 dark:text-purple-300">
              Step {step} of 3
            </div>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-6">
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Mobile Number (with country code)</label>
                  <input
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Password (minimum 8 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Street Address</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Street / Locality"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Profile Photograph</label>
                  <label className="flex items-center gap-3 rounded-xl border border-dashed border-purple-300 dark:border-purple-800 bg-[#F7F6FB] dark:bg-[#0D0B16] p-4 cursor-pointer hover:bg-purple-50/50">
                    <Upload className="h-5 w-5 text-purple-700 dark:text-purple-300 shrink-0" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      {avatarFile ? avatarFile.name : 'Select clear headshot photo (JPG or PNG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5">Vehicle Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {VEHICLE_OPTIONS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVehicleType(v)}
                        className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                          vehicleType === v
                            ? 'border-purple-700 bg-purple-700 text-white'
                            : 'border-[#E8E5F3] dark:border-[#2A2442] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Vehicle Registration Number {vehicleType === 'Bicycle' ? '(Optional)' : ''}
                  </label>
                  <input
                    type="text"
                    required={vehicleType !== 'Bicycle'}
                    value={vehicleRegNumber}
                    onChange={(e) => setVehicleRegNumber(e.target.value)}
                    placeholder="e.g. KA01AB1234"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Driving Licence Number {vehicleType === 'Bicycle' ? '(Optional)' : ''}
                  </label>
                  <input
                    type="text"
                    required={vehicleType !== 'Bicycle'}
                    value={drivingLicenceNumber}
                    onChange={(e) => setDrivingLicenceNumber(e.target.value)}
                    placeholder="DL-1420110012345"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Emergency Contact Name</label>
                  <input
                    type="text"
                    required
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                    placeholder="Family member or trusted contact"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    required
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    placeholder="+919876500000"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Account Holder Name</label>
                    <input
                      type="text"
                      required
                      value={bankAccountHolder}
                      onChange={(e) => setBankAccountHolder(e.target.value)}
                      placeholder="As on bank passbook"
                      className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Bank Account Number</label>
                    <input
                      type="text"
                      required
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="Only last 4 digits stored in profile"
                      className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">IFSC / Routing Code</label>
                    <input
                      type="text"
                      required
                      value={bankIfscOrRouting}
                      onChange={(e) => setBankIfscOrRouting(e.target.value)}
                      placeholder="HDFC0001234"
                      className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">UPI ID (Optional)</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="driver@upi"
                      className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                    />
                  </div>
                </div>

                {/* Mobile OTP Verification Panel */}
                <div className="rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16] border border-[#E8E5F3] dark:border-[#2A2442] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-purple-700 dark:text-purple-300" />
                      <span className="text-xs font-semibold">Mobile OTP Verification ({mobileNumber || 'No number'})</span>
                    </div>
                    {otpVerified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                  </div>
                  {!otpVerified && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSendOtp()}
                        disabled={!configured}
                        className="min-h-[40px] rounded-xl border border-purple-300 dark:border-purple-800 px-3.5 text-xs font-semibold text-purple-800 dark:text-purple-200 cursor-pointer disabled:opacity-50"
                      >
                        {otpSent ? 'Resend SMS OTP' : 'Send SMS OTP'}
                      </button>
                      {otpSent && (
                        <>
                          <input
                            type="text"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            className="min-h-[40px] w-32 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-white dark:bg-[#171426] px-3 text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => void handleVerifyOtp()}
                            className="min-h-[40px] rounded-xl bg-purple-700 px-3.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            Verify Code
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-[#E8E5F3] dark:border-[#2A2442]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] px-4 text-sm font-medium cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-purple-700 hover:bg-purple-800 px-5 text-sm font-semibold text-white cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || !configured}
                  className="min-h-[44px] rounded-xl bg-purple-700 hover:bg-purple-800 px-6 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Complete Registration'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
