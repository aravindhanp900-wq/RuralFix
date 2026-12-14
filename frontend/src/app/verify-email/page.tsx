'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, mapFirebaseAuthError } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../services/firebase/rbac';
import { AuthShell } from '../../components/auth/AuthShell';
import {
  MailCheck,
  RefreshCw,
  Send,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export default function VerifyEmailPage() {
  const router = useRouter();
  const {
    firebaseUser,
    role,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuth();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRefresh = async () => {
    setError(null);
    setMessage(null);
    setChecking(true);
    try {
      const verified = await refreshVerificationStatus();
      if (verified) {
        setMessage('Email verified successfully! Redirecting to your dashboard...');
        setTimeout(() => router.replace(getDefaultRouteForRole(role)), 800);
      } else {
        setError('Your email is not verified yet. Please click the verification link in your inbox (check spam folder too).');
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setMessage(null);
    setResending(true);
    try {
      await resendVerificationEmail();
      setCooldown(45);
      setMessage('Verification email sent! Please check your inbox.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verify Your Email Address"
      subtitle="Email verification is required before accessing RuralFix civic or agricultural modules."
    >
      <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-forest-800 text-limeaccent-400 flex items-center justify-center flex-shrink-0">
          <MailCheck className="w-5 h-5" />
        </div>
        <div className="text-xs space-y-1">
          <p className="font-bold text-sage-900">Verification Link Sent</p>
          <p className="text-sage-600 leading-relaxed">
            We sent a verification link to{' '}
            <strong className="text-forest-800">{firebaseUser?.email || 'your registered email'}</strong>.
            Open the email and click the link, then click <strong>Refresh Status</strong> below.
          </p>
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleRefresh}
          disabled={checking || !firebaseUser}
          className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
        >
          {checking ? (
            <Loader2 className="w-4 h-4 animate-spin text-limeaccent-400" />
          ) : (
            <RefreshCw className="w-4 h-4 text-limeaccent-400" />
          )}
          <span>I Have Verified — Refresh Status</span>
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0 || !firebaseUser}
          className="w-full bg-sage-100 hover:bg-sage-200 disabled:opacity-50 text-forest-800 font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Send className="w-4 h-4" />
          <span>
            {cooldown > 0
              ? `Resend Available in ${cooldown}s`
              : resending
              ? 'Sending...'
              : 'Resend Verification Email'}
          </span>
        </button>
      </div>

      <div className="pt-2 border-t border-sage-100 flex items-center justify-between text-xs">
        {firebaseUser ? (
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace('/login');
            }}
            className="text-sage-600 hover:text-rose-700 font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out & switch account</span>
          </button>
        ) : (
          <Link href="/login" className="font-bold text-emerald-700 hover:underline">
            ← Back to Sign In
          </Link>
        )}
      </div>
    </AuthShell>
  );
}
