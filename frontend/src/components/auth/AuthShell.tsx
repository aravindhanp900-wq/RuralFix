'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { missingFirebaseConfigVariables } from '../../services/firebase/client';
import { BrandLogo } from '../ui/BrandLogo';
import { ShieldCheck, MailCheck, Smartphone, Globe, AlertTriangle } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  showConfigurationWarning?: boolean;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  subtitle,
  children,
  showConfigurationWarning = true,
}) => {
  const { language, setLanguage } = useApp();
  const { isConfigured } = useAuth();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F9F5] text-[#17231D]">
      {/* Left Brand & Agricultural Illustration Panel */}
      <div className="relative lg:w-[46%] xl:w-[48%] rf-hero-gradient text-white p-6 sm:p-10 lg:p-12 flex flex-col justify-between overflow-hidden">
        {/* Animated Ambient Background Elements */}
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-emerald-500/20 blur-3xl animate-pulse pointer-events-none" />
        <div
          className="absolute bottom-10 -right-20 w-96 h-96 rounded-full bg-limeaccent-400/15 blur-3xl animate-pulse pointer-events-none"
          style={{ animationDuration: '4.5s' }}
        />
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{
          backgroundImage: 'radial-gradient(#B8E986 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }} />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo darkSurface />
          </Link>

          <div className="flex items-center bg-white/10 p-0.5 rounded-xl border border-white/15">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 ${
                language === 'en' ? 'bg-limeaccent-400 text-forest-900' : 'text-white/80 hover:text-white'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>EN</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors ${
                language === 'ta' ? 'bg-limeaccent-400 text-forest-900' : 'text-white/80 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>

        {/* Center Hero Copy & Custom Agricultural SVG Illustration */}
        <div className="relative z-10 my-8 lg:my-0 space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-limeaccent-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Zero-Trust Firebase RBAC Platform</span>
            </span>
            <h2 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight">
              {language === 'ta'
                ? 'பாதுகாப்பான கிராம உள்கட்டமைப்பு & AI விவசாய தளம்'
                : 'Smart Village Governance & Precision Agriculture'}
            </h2>
            <p className="text-xs sm:text-sm text-sage-200 leading-relaxed max-w-lg">
              {language === 'ta'
                ? 'மின்னஞ்சல் சரிபார்ப்பு, சாதன பாதுகாப்பு எச்சரிக்கைகள் மற்றும் பங்கு அடிப்படையிலான அணுகலுடன் பாதுகாக்கப்பட்ட தளம்.'
                : 'Protected with Firebase Authentication, device-aware login email alerts, and role-based access for Citizens, Farmers, Workers, and Panchayat Officers.'}
            </p>
          </div>

          {/* Custom Agricultural & Smart Village Illustration */}
          <div className="hidden sm:block rounded-3xl bg-white/[0.06] border border-white/15 p-5 backdrop-blur-xs">
            <svg
              viewBox="0 0 460 175"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto"
            >
              {/* Sky glow & Sun */}
              <circle cx="385" cy="44" r="24" fill="#B8E986" fillOpacity="0.22" />
              <circle cx="385" cy="44" r="14" fill="#B8E986" />
              {/* Distant hills */}
              <path
                d="M0 132 C70 92, 150 98, 230 125 C310 150, 390 100, 460 122 L460 175 L0 175 Z"
                fill="#1B4B33"
              />
              {/* Terraced crop fields */}
              <path
                d="M0 144 C110 124, 210 154, 320 138 C385 128, 425 138, 460 146 L460 175 L0 175 Z"
                fill="#16A36A"
                fillOpacity="0.55"
              />
              <path
                d="M0 158 C130 146, 260 166, 460 154 L460 175 L0 175 Z"
                fill="#0E6A45"
              />
              {/* Solar Smart Pole */}
              <rect x="84" y="64" width="5" height="78" rx="2.5" fill="#E6EEE7" />
              <path d="M86 66 L108 58 L112 64 L86 72 Z" fill="#B8E986" />
              <circle cx="110" cy="64" r="6" fill="#B8E986" fillOpacity="0.35" />
              {/* Panchayat Digital Node */}
              <rect x="160" y="88" width="64" height="52" rx="8" fill="#FFFFFF" fillOpacity="0.14" stroke="#B8E986" strokeOpacity="0.45" />
              <path d="M154 90 L192 66 L230 90 Z" fill="#B8E986" fillOpacity="0.85" />
              <rect x="184" y="114" width="16" height="26" rx="3" fill="#B8E986" fillOpacity="0.7" />
              {/* AI Crop Leaf Node */}
              <path
                d="M308 136 C308 102, 336 82, 358 78 C356 106, 338 130, 308 136 Z"
                fill="#B8E986"
              />
              <path d="M308 136 C324 118, 338 102, 352 84" stroke="#123B2A" strokeWidth="2.5" strokeLinecap="round" />
              {/* Connection arcs */}
              <path
                d="M112 62 C150 38, 250 38, 344 74"
                stroke="#B8E986"
                strokeOpacity="0.55"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            </svg>
          </div>
        </div>

        {/* Bottom Security Feature Strip */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
          <div className="p-3 rounded-2xl bg-white/[0.08] border border-white/10 flex items-center gap-2.5">
            <MailCheck className="w-4 h-4 text-limeaccent-400 flex-shrink-0" />
            <span className="text-sage-100 font-medium">Instant Email Alerts on Every Login</span>
          </div>
          <div className="p-3 rounded-2xl bg-white/[0.08] border border-white/10 flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-limeaccent-400 flex-shrink-0" />
            <span className="text-sage-100 font-medium">New Device & Location Detection</span>
          </div>
          <div className="p-3 rounded-2xl bg-white/[0.08] border border-white/10 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-limeaccent-400 flex-shrink-0" />
            <span className="text-sage-100 font-medium">Strict Firestore Role Enforcement</span>
          </div>
        </div>
      </div>

      {/* Right Glass Auth Card Panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          {!isConfigured && showConfigurationWarning && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2.5 shadow-xs">
              <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold block">
                  {missingFirebaseConfigVariables.length > 0
                    ? 'Firebase Environment Not Configured'
                    : 'Firebase Initialization Failed'}
                </strong>
                <p className="mt-0.5 text-amber-800 leading-relaxed">
                  {missingFirebaseConfigVariables.length > 0 ? (
                    <>
                      Firebase configuration is read at build time. Add the missing variables below
                      to <code className="font-mono bg-amber-100 px-1 rounded">frontend/.env.local</code>{' '}
                      for local development, or to Vercel Project Settings → Environment Variables
                      for deployment, then restart or redeploy.
                    </>
                  ) : (
                    <>
                      All required environment variables are present, but Firebase failed to
                      initialize. Verify the Firebase Web App values match the existing project and
                      rebuild; configuration values are never logged.
                    </>
                  )}
                </p>
                <ul className="mt-2 list-inside list-disc space-y-0.5 font-mono text-[11px]">
                  {missingFirebaseConfigVariables.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-sage-200 shadow-elevated p-6 sm:p-8 space-y-6 animate-fade-up">
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-forest-800 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-sage-500">{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
