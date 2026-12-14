'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth, mapFirebaseAuthError } from '../../context/AuthContext';
import { AuthShell } from '../../components/auth/AuthShell';
import {
  PasswordStrengthMeter,
  evaluatePasswordStrength,
} from '../../components/auth/PasswordStrengthMeter';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Send,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from 'lucide-react';

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { sendPasswordReset, completePasswordReset, isConfigured } = useAuth();

  const oobCode = searchParams?.get('oobCode') || '';
  const mode = searchParams?.get('mode') || '';
  const isResetMode = Boolean(oobCode && (mode === 'resetPassword' || mode === ''));

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSuccessMsg(
        'If an account exists for that email, a Firebase password reset link has been sent. Please check your inbox.'
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.checks.length || strength.score < 3) {
      setError('Please choose a stronger password (8+ characters with mixed character types).');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await completePasswordReset(oobCode, newPassword);
      setSuccessMsg('Password reset complete! Redirecting to login...');
      setTimeout(() => router.replace('/login'), 1500);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={isResetMode ? 'Set a New Password' : 'Reset Your Password'}
      subtitle={
        isResetMode
          ? 'Enter a strong new password to secure your RuralFix account.'
          : 'Enter your registered email address and we will send you a secure reset link.'
      }
    >
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isResetMode ? (
        <form onSubmit={handleCompleteReset} className="space-y-4 text-xs">
          <div>
            <label htmlFor="reset-new-pw" className="block font-bold text-sage-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-sage-400 absolute left-3.5 top-3" />
              <input
                id="reset-new-pw"
                type={showPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-sage-400 hover:text-forest-800"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <PasswordStrengthMeter password={newPassword} />

          <div>
            <label htmlFor="reset-confirm-pw" className="block font-bold text-sage-700 mb-1">
              Confirm New Password
            </label>
            <input
              id="reset-confirm-pw"
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-limeaccent-400" />
            ) : (
              <KeyRound className="w-4 h-4 text-limeaccent-400" />
            )}
            <span>Update Password</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequestReset} className="space-y-4 text-xs">
          <div>
            <label htmlFor="forgot-email" className="block font-bold text-sage-700 mb-1">
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-sage-400 absolute left-3.5 top-3.5" />
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@village.in"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-xs sm:text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-limeaccent-400" />
            ) : (
              <Send className="w-4 h-4 text-limeaccent-400" />
            )}
            <span>{submitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}</span>
          </button>
        </form>
      )}

      <div className="pt-2 border-t border-sage-100">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-forest-800 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F9F5]" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
