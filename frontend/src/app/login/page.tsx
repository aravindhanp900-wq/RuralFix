'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, mapFirebaseAuthError } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { getDefaultRouteForRole } from '../../services/firebase/rbac';
import { AuthShell } from '../../components/auth/AuthShell';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithEmail, loginWithGoogle, isConfigured } = useAuth();
  const { language } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const justVerified = searchParams.get('verified') === '1';
  const redirectTarget = searchParams.get('redirect');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginWithEmail(email, password);
      if (!result.user.emailVerified) {
        router.replace('/verify-email');
        return;
      }
      const destination =
        redirectTarget && redirectTarget.startsWith('/')
          ? redirectTarget
          : getDefaultRouteForRole(result.profile.role);
      router.replace(destination);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (!result) return; // Redirect flow initiated
      if (!result.user.emailVerified) {
        router.replace('/verify-email');
        return;
      }
      const destination =
        redirectTarget && redirectTarget.startsWith('/')
          ? redirectTarget
          : getDefaultRouteForRole(result.profile.role);
      router.replace(destination);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      title={language === 'ta' ? 'உங்கள் கணக்கில் உள்நுழையவும்' : 'Welcome Back to RuralFix'}
      subtitle={
        language === 'ta'
          ? 'கிராம குறைதீர்ப்பு மற்றும் விவசாய சேவைகளை அணுக உள்நுழையவும்.'
          : 'Sign in with your verified account to access civic & agro dashboards.'
      }
    >
      {justVerified && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Email verified! You can now sign in securely.</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Google Auth Button */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={googleLoading || submitting || !isConfigured}
        className="w-full py-3 px-4 rounded-xl border border-sage-200 bg-white hover:bg-sage-50 disabled:opacity-50 text-sage-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-xs transition-all active:scale-[0.99]"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        )}
        <span>{language === 'ta' ? 'Google மூலம் தொடரவும்' : 'Continue with Google'}</span>
      </button>

      <div className="relative flex items-center justify-center">
        <div className="border-t border-sage-200 w-full" />
        <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-sage-400">
          {language === 'ta' ? 'அல்லது' : 'or'}
        </span>
        <div className="border-t border-sage-200 w-full" />
      </div>

      {/* Email & Password Form */}
      <form onSubmit={handleEmailLogin} className="space-y-4 text-xs sm:text-sm">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-bold text-sage-700">
            {language === 'ta' ? 'மின்னஞ்சல் முகவரி' : 'Email Address'}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-sage-400 absolute left-3.5 top-3.5" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@village.in"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-bold text-sage-700">
              {language === 'ta' ? 'கடவுச்சொல்' : 'Password'}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-bold text-emerald-700 hover:text-forest-800 hover:underline"
            >
              {language === 'ta' ? 'மறந்துவிட்டதா?' : 'Forgot password?'}
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-sage-400 absolute left-3.5 top-3.5" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-11 py-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-xs sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-3 text-sage-400 hover:text-forest-800 p-0.5"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || googleLoading || !isConfigured}
          className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin text-limeaccent-400" />
          ) : (
            <LogIn className="w-4 h-4 text-limeaccent-400" />
          )}
          <span>
            {submitting
              ? language === 'ta'
                ? 'உள்நுழைகிறது...'
                : 'Signing In...'
              : language === 'ta'
              ? 'உள்நுழையவும்'
              : 'Sign In Securely'}
          </span>
        </button>
      </form>

      <p className="text-center text-xs text-sage-600 pt-1">
        {language === 'ta' ? 'புதிய பயனரா?' : "Don't have an account?"}{' '}
        <Link href="/signup" className="font-bold text-emerald-700 hover:text-forest-800 hover:underline">
          {language === 'ta' ? 'கணக்கை உருவாக்கு' : 'Create account'}
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F9F5]" />}>
      <LoginFormContent />
    </Suspense>
  );
}
