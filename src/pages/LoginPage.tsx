import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Smartphone, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SupabaseSetupCard } from '../components/SupabaseSetupCard';

export const LoginPage: React.FC = () => {
  const {
    configured,
    signInWithEmail,
    sendMobileOtp,
    verifyMobileOtp,
    sendPasswordReset,
    resendVerificationEmail,
  } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'password' | 'otp' | 'forgot'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmail(email, password);
      showToast('Welcome Back', 'Signed in to Cafe 24/7 Driver.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast('Sign In Failed', err instanceof Error ? err.message : 'Check your credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!otpSent) {
        await sendMobileOtp(mobile);
        setOtpSent(true);
        showToast('OTP Sent', 'Enter the 6-digit SMS code sent to your mobile.', 'success');
      } else {
        await verifyMobileOtp(mobile, otpToken);
        showToast('Signed In', 'Mobile OTP verified.', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      showToast('OTP Error', err instanceof Error ? err.message : 'Unable to verify OTP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendPasswordReset(email);
      showToast('Reset Link Sent', 'Check your inbox for password recovery instructions.', 'success');
      setMode('password');
    } catch (err) {
      showToast('Reset Failed', err instanceof Error ? err.message : 'Could not send reset email.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) {
      showToast('Email Needed', 'Enter your email address first.', 'warning');
      return;
    }
    try {
      await resendVerificationEmail(email);
      showToast('Verification Email Sent', 'Check your inbox to verify your email address.', 'success');
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Could not resend email.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6FB] dark:bg-[#0D0B16] py-10 px-4">
      <div className="max-w-lg mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-purple-700">
            <ArrowLeft className="h-4 w-4" />
            <span>Home</span>
          </Link>
          <Link to="/register" className="text-sm font-semibold text-purple-700 dark:text-purple-300">
            New Partner? Register
          </Link>
        </div>

        {!configured && <SupabaseSetupCard compact />}

        <div className="rounded-2xl bg-white dark:bg-[#171426] border border-[#E8E5F3] dark:border-[#2A2442] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Sign in to Cafe 24/7 Driver
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Access your 24/7 delivery queue, live routes, and payout ledger.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F7F6FB] dark:bg-[#0D0B16]">
            <button
              type="button"
              onClick={() => setMode('password')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'password'
                  ? 'bg-white dark:bg-[#171426] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => setMode('otp')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'otp'
                  ? 'bg-white dark:bg-[#171426] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'forgot'
                  ? 'bg-white dark:bg-[#171426] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Reset Password
            </button>
          </div>

          {mode === 'password' && (
            <form onSubmit={(e) => void handlePasswordLogin(e)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] pl-10 pr-3.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] pl-10 pr-3.5 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full min-h-[48px] rounded-xl bg-purple-700 hover:bg-purple-800 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="text-xs font-medium text-purple-700 dark:text-purple-300 hover:underline cursor-pointer"
                >
                  Resend verification email
                </button>
              </div>
            </form>
          )}

          {mode === 'otp' && (
            <form onSubmit={(e) => void handleOtpSubmit(e)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Mobile Number</label>
                <div className="relative">
                  <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] pl-10 pr-3.5 text-sm"
                  />
                </div>
              </div>
              {otpSent && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">6-Digit SMS Code</label>
                  <input
                    type="text"
                    required
                    value={otpToken}
                    onChange={(e) => setOtpToken(e.target.value)}
                    placeholder="123456"
                    className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm font-mono"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full min-h-[48px] rounded-xl bg-purple-700 hover:bg-purple-800 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Processing...' : otpSent ? 'Verify & Sign In' : 'Send SMS OTP'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={(e) => void handleForgotPassword(e)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Registered Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="driver@example.com"
                  className="w-full min-h-[44px] rounded-xl border border-[#E8E5F3] dark:border-[#2A2442] bg-[#F7F6FB] dark:bg-[#0D0B16] px-3.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !configured}
                className="w-full min-h-[48px] rounded-xl bg-purple-700 hover:bg-purple-800 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Password Reset Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
