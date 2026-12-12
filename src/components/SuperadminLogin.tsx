import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { SUPERADMIN_PROFILE } from '../utils/tenantDatabase';
import { AppFooter } from './AppFooter';

interface SuperadminLoginProps {
  onBackToLanding: () => void;
  onSignInWithCredentials: (
    staffId: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSignInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  busy: boolean;
}

export const SuperadminLogin: React.FC<SuperadminLoginProps> = ({
  onBackToLanding,
  onSignInWithCredentials,
  onSignInWithGoogle,
  busy,
}) => {
  const [staffId, setStaffId] = useState<string>(SUPERADMIN_PROFILE.staffId);
  const [password, setPassword] = useState<string>('•••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!staffId.trim() || !password) {
      setError('Enter your Superadmin ID and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onSignInWithCredentials(staffId.trim(), password);
      if (!res.ok) {
        setError(res.error || 'Invalid Superadmin credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    const res = await onSignInWithGoogle();
    if (!res.ok) {
      setError(res.error || 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-dvh w-full flex flex-col bg-[#F6F8F7] text-[#14221B] overflow-x-clip">
      <main className="flex-1 safe-top flex items-center justify-center px-4 sm:px-6 py-5 sm:py-8">
        <div className="w-full max-w-[440px] bg-white border border-[#DCE3DF] rounded-[8px] p-5 sm:p-7 space-y-4 sm:space-y-5">
          <div className="space-y-1.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[6px] bg-[#134229] text-[#E8CA43] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="font-display font-bold text-[21px] sm:text-[24px] tracking-tight text-[#102018] pt-0.5">
              Superadmin Console
            </h1>
            <p className="text-[13px] text-[#4E5F55] leading-relaxed">
              Restricted to <span className="font-semibold text-[#14221B]">{SUPERADMIN_PROFILE.name}</span>.
              Manage every registered school, isolated database, uploaded logo, and support report.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-[6px] text-[13px] text-red-800">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-[13.5px]">
            <label className="block space-y-1.5">
              <span className="font-medium text-[#2A3A31]">Superadmin ID</span>
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                autoComplete="username"
                className="w-full h-11 px-3.5 font-mono-num bg-white border border-[#C6D1CA] rounded-[6px] text-[#14221B] focus:outline-none focus:border-[#134229]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-medium text-[#2A3A31]">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full h-11 pl-3.5 pr-11 bg-white border border-[#C6D1CA] rounded-[6px] text-[#14221B] focus:outline-none focus:border-[#134229]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#5D6E64] hover:text-[#14221B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting || busy}
              className="w-full h-11 px-4 text-[14px] font-semibold text-white bg-[#134229] hover:bg-[#0D301D] rounded-[6px] transition-colors cursor-pointer disabled:opacity-55"
            >
              {submitting ? 'Verifying...' : 'Sign in as Superadmin'}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-1 border-t border-[#E2E8E4]" />
            <span className="px-3 text-[12px] text-[#64756B]">or</span>
            <div className="flex-1 border-t border-[#E2E8E4]" />
          </div>

          <button
            type="button"
            disabled={busy || submitting}
            onClick={handleGoogle}
            className="w-full h-11 px-4 text-[13.5px] font-semibold text-[#14221B] bg-white border border-[#C6D1CA] hover:bg-[#F4F7F5] rounded-[6px] transition-colors cursor-pointer disabled:opacity-55"
          >
            {busy ? 'Connecting Google...' : 'Continue with Superadmin Google Account'}
          </button>

          <p className="text-[12px] text-[#5E6E65] text-center">
            Authorized account: {SUPERADMIN_PROFILE.email}
          </p>
        </div>
      </main>

      <AppFooter schoolName="De-graft Technologies" compact className="bg-white safe-bottom" />
    </div>
  );
};
