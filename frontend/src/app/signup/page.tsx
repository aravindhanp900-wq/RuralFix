'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, mapFirebaseAuthError } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { PublicRegistrationRole } from '../../types';
import { getDefaultRouteForRole } from '../../services/firebase/rbac';
import { AuthShell } from '../../components/auth/AuthShell';
import {
  PasswordStrengthMeter,
  evaluatePasswordStrength,
} from '../../components/auth/PasswordStrengthMeter';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  Loader2,
  Tractor,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const { registerWithEmail, loginWithGoogle, isConfigured } = useAuth();
  const { language } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<PublicRegistrationRole>('citizen');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    const strength = evaluatePasswordStrength(password);
    if (!strength.checks.length || strength.score < 3) {
      setError(
        'Please choose a stronger password (at least 8 characters with uppercase, numbers, or symbols).'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { needsVerification } = await registerWithEmail({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role: selectedRole,
      });

      if (needsVerification) {
        router.replace('/verify-email');
      } else {
        router.replace(getDefaultRouteForRole(selectedRole));
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (!result) return;
      router.replace(getDefaultRouteForRole(result.profile.role));
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      title={language === 'ta' ? 'புதிய கணக்கை உருவாக்கு' : 'Create Your RuralFix Account'}
      subtitle={
        language === 'ta'
          ? 'குடிமக்கள் அல்லது விவசாயி கணக்கைத் தொடங்கி மின்னஞ்சலை சரிபார்க்கவும்.'
          : 'Register as a Village Citizen or Cultivator. Email verification is required.'
      }
    >
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignup}
        disabled={googleLoading || submitting || !isConfigured}
        className="w-full py-2.5 px-4 rounded-xl border border-sage-200 bg-white hover:bg-sage-50 disabled:opacity-50 text-sage-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-xs transition-all"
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
        <span>{language === 'ta' ? 'Google மூலம் பதிவு செய்' : 'Continue with Google'}</span>
      </button>

      <div className="relative flex items-center justify-center">
        <div className="border-t border-sage-200 w-full" />
        <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-sage-400">
          {language === 'ta' ? 'அல்லது' : 'or'}
        </span>
        <div className="border-t border-sage-200 w-full" />
      </div>

      <form onSubmit={handleSignup} className="space-y-3.5 text-xs">
        <div>
          <label htmlFor="signup-name" className="block font-bold text-sage-700 mb-1">
            {language === 'ta' ? 'முழுப் பெயர்' : 'Full Name'}
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-sage-400 absolute left-3.5 top-3" />
            <input
              id="signup-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Aravindhan P."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block font-bold text-sage-700 mb-1">
            {language === 'ta' ? 'மின்னஞ்சல் முகவரி' : 'Email Address'}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-sage-400 absolute left-3.5 top-3" />
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
        </div>

        {/* Public Registration Role Selector (Strictly Citizen or Farmer) */}
        <div className="space-y-1.5">
          <label className="block font-bold text-sage-700">
            {language === 'ta' ? 'பயனர் வகை' : 'Account Role'}
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedRole('citizen')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                selectedRole === 'citizen'
                  ? 'border-forest-800 bg-sage-50 ring-2 ring-emerald-600/20 text-forest-800 font-bold'
                  : 'border-sage-200 bg-white text-sage-700 hover:bg-sage-50'
              }`}
            >
              <UserCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold">Citizen</span>
                <span className="block text-[10px] text-sage-500">Civic Issues</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('farmer')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                selectedRole === 'farmer'
                  ? 'border-forest-800 bg-sage-50 ring-2 ring-emerald-600/20 text-forest-800 font-bold'
                  : 'border-sage-200 bg-white text-sage-700 hover:bg-sage-50'
              }`}
            >
              <Tractor className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <div>
                <span className="block text-xs font-bold">Farmer</span>
                <span className="block text-[10px] text-sage-500">Agro & Crops</span>
              </div>
            </button>
          </div>
          <p className="text-[10px] text-sage-500 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-emerald-600 flex-shrink-0" />
            <span>Worker, Authority & Admin roles are provisioned by System Admins.</span>
          </p>
        </div>

        <div>
          <label htmlFor="signup-password" className="block font-bold text-sage-700 mb-1">
            {language === 'ta' ? 'கடவுச்சொல்' : 'Password'}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-sage-400 absolute left-3.5 top-3" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 text-sage-400 hover:text-forest-800 p-0.5"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <PasswordStrengthMeter password={password} />

        <div>
          <label htmlFor="signup-confirm" className="block font-bold text-sage-700 mb-1">
            {language === 'ta' ? 'கடவுச்சொல் உறுதிப்படுத்தல்' : 'Confirm Password'}
          </label>
          <input
            id="signup-confirm"
            type={showPassword ? 'text' : 'password'}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || googleLoading || !isConfigured}
          className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin text-limeaccent-400" />
          ) : (
            <UserPlus className="w-4 h-4 text-limeaccent-400" />
          )}
          <span>
            {submitting
              ? language === 'ta'
                ? 'உருவாக்குகிறது...'
                : 'Creating Account...'
              : language === 'ta'
              ? 'கணக்கை உருவாக்கு'
              : 'Create Account'}
          </span>
        </button>
      </form>

      <p className="text-center text-xs text-sage-600">
        {language === 'ta' ? 'ஏற்கனவே கணக்கு உள்ளதா?' : 'Already have an account?'}{' '}
        <Link href="/login" className="font-bold text-emerald-700 hover:text-forest-800 hover:underline">
          {language === 'ta' ? 'உள்நுழையவும்' : 'Sign in'}
        </Link>
      </p>
    </AuthShell>
  );
}
