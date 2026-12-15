'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../services/firebase/rbac';
import { UserRole } from '../types';
import { UserGuideModal } from './UserGuideModal';
import { BrandLogo } from './ui/BrandLogo';
import { VoiceAssistantModal } from './VoiceAssistantModal';
import { createDashboardBriefing } from '../services/voiceService';
import {
  Volume2,
  VolumeX,
  Mic,
  Navigation,
  Pause,
  Play,
  PlusCircle,
  UserCheck,
  Layers,
  Wrench,
  Tractor,
  Building2,
  Bell,
  BookOpen,
  Menu,
  PanelLeft,
  ChevronDown,
  Globe,
  CheckCircle2,
  Clock,
  ShieldAlert,
  LogOut,
  ShieldCheck,
  Link2,
} from 'lucide-react';

interface NavbarProps {
  onOpenReportModal: () => void;
  onOpenMobileMenu: () => void;
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenReportModal,
  onOpenMobileMenu,
  onToggleSidebar,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isVoiceMenuOpen, setIsVoiceMenuOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [voiceModalMode, setVoiceModalMode] = useState<'assistant' | 'navigation'>('assistant');
  const [linkStatusMsg, setLinkStatusMsg] = useState<string | null>(null);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const voiceRef = useRef<HTMLDivElement>(null);

  const {
    language,
    setLanguage,
    t,
    isSpeaking,
    isPaused,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    speakText,
    complaints,
    weather,
    farmerProfile,
  } = useApp();

  const { firebaseUser, userProfile, role, logout, linkGoogleToCurrentUser } = useAuth();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
      if (voiceRef.current && !voiceRef.current.contains(e.target as Node)) {
        setIsVoiceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pendingCount = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'assigned'
  ).length;

  const pageTitleMap: Record<string, { en: string; ta: string }> = {
    '/': { en: 'Executive Command Dashboard', ta: 'முகப்பு & கண்காணிப்பு பலகை' },
    '/ruralfix': { en: 'Village Grievance Redressal', ta: 'கிராம குறைதீர்ப்பு & புகார்கள்' },
    '/ruralfix/authority': { en: 'Panchayat Authority Center', ta: 'பஞ்சாயத்து அதிகாரி மையம்' },
    '/ruralfix/worker': { en: 'Field Worker Dispatch', ta: 'களப்பணியாளர் பணி பலகை' },
    '/agro': { en: 'Agro MedKnow Hub', ta: 'விவசாய வழிகாட்டி & வானிலை' },
    '/agro/disease-detect': { en: 'AI Crop Disease Doctor', ta: 'AI பயிர் இலை மருத்துவர்' },
    '/agro/recommend': { en: 'Soil & Crop Advisor', ta: 'மண் பரிசோதனை & பயிர் தேர்வு' },
    '/agro/market': { en: 'Mandi Market Intelligence', ta: 'மண்டி நேரடி சந்தை விலை' },
    '/agro/schemes': { en: 'Government Schemes & DBT', ta: 'அரசு மானிய திட்டங்கள்' },
    '/map': { en: 'Village Satellite GIS Map', ta: 'கிராம செயற்கைக்கோள் வரைபடம்' },
    '/ai-assistant': { en: 'AgroBot AI Assistant', ta: 'உழவன் தோழன் AI உதவியாளர்' },
    '/reports': { en: 'Panchayat Governance Audit', ta: 'பஞ்சாயத்து தணிக்கை அறிக்கை' },
    '/admin': { en: 'System Admin Governance', ta: 'நிர்வாகி & பாதுகாப்பு மையம்' },
  };

  const currentTitle = pageTitleMap[pathname] || { en: 'RuralFix Nexus', ta: 'ரூரல்ஃபிக்ஸ்' };

  const roleMeta: Record<UserRole, { labelEn: string; labelTa: string; icon: React.ReactNode }> = {
    citizen: { labelEn: 'Village Citizen', labelTa: 'பொதுமக்கள்', icon: <UserCheck className="w-4 h-4 text-emerald-600" /> },
    authority: { labelEn: 'Panchayat Officer', labelTa: 'பஞ்சாயத்து அதிகாரி', icon: <Building2 className="w-4 h-4 text-forest-800" /> },
    worker: { labelEn: 'Maintenance Worker', labelTa: 'களப்பணியாளர்', icon: <Wrench className="w-4 h-4 text-amber-600" /> },
    farmer: { labelEn: 'Farmer / Cultivator', labelTa: 'விவசாயி', icon: <Tractor className="w-4 h-4 text-emerald-700" /> },
    admin: { labelEn: 'System Admin', labelTa: 'நிர்வாகி', icon: <Layers className="w-4 h-4 text-forest-700" /> },
  };

  const activeRoleObj = roleMeta[role] || roleMeta.citizen;
  const hasGoogleLinked = Boolean(
    firebaseUser?.providerData?.some((p) => p.providerId === 'google.com')
  );

  const notifications = [
    ...complaints.slice(0, 3).map((c) => ({
      id: c.id,
      title: c.title,
      meta: `${c.id} • ${c.location.village} • ${c.status.replace('_', ' ')}`,
      type: c.severity === 'critical' ? 'alert' : c.status === 'verified' ? 'success' : 'info',
      href: c.status === 'repaired' ? '/ruralfix/authority' : '/ruralfix',
    })),
    ...(weather.activeAlert
      ? [
          {
            id: 'weather-alert',
            title: language === 'ta' ? weather.activeAlert.titleTamil : weather.activeAlert.title,
            meta: language === 'ta' ? weather.activeAlert.actionTamil : weather.activeAlert.action,
            type: 'warning',
            href: '/agro',
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-sage-200 print-hide">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Mobile Menu, Desktop Collapse Toggle, Page Context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl border border-sage-200 bg-sage-50 text-forest-800 hover:bg-sage-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            title="Toggle sidebar"
            className="hidden lg:inline-flex p-2 rounded-xl border border-sage-200 bg-sage-50/70 text-sage-600 hover:text-forest-800 hover:bg-sage-100 transition-colors"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div className="lg:hidden">
            <BrandLogo compact />
          </div>

          <div className="hidden sm:block min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm md:text-base font-bold text-sage-900 truncate">
                {language === 'ta' ? currentTitle.ta : currentTitle.en}
              </h2>
              <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sage-100 border border-sage-200 text-[11px] font-semibold text-forest-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Ammapettai Panchayat
              </span>
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => {
              setVoiceModalMode('assistant');
              setIsVoiceAssistantOpen(true);
            }}
            title={language === 'ta' ? 'குரல் உதவியாளர்' : 'Voice assistant'}
            aria-label={language === 'ta' ? 'குரல் உதவியாளரைத் திற' : 'Open voice assistant'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-forest-800 transition-colors hover:bg-emerald-100"
          >
            <Mic className="h-4 w-4 text-emerald-700" />
            <span className="hidden xl:inline">{language === 'ta' ? 'உதவியாளர்' : 'Assistant'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setVoiceModalMode('navigation');
              setIsVoiceAssistantOpen(true);
            }}
            title={language === 'ta' ? 'குரல் வழிசெலுத்தல்' : 'Voice navigation'}
            aria-label={language === 'ta' ? 'குரல் வழிசெலுத்தலைத் திற' : 'Open voice navigation'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sage-200 bg-white px-2.5 py-2 text-xs font-semibold text-sage-700 transition-colors hover:bg-sage-50"
          >
            <Navigation className="h-4 w-4 text-emerald-700" />
            <span className="hidden xl:inline">{language === 'ta' ? 'வழிசெலுத்தல்' : 'Navigate'}</span>
          </button>

          {/* User Guide */}
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            title="Open Easy User Guide"
            className="px-2.5 sm:px-3 py-2 rounded-xl border border-sage-200 bg-sage-50 hover:bg-sage-100 text-forest-800 font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span className="hidden md:inline">{language === 'ta' ? 'வழிகாட்டி' : 'Guide'}</span>
          </button>

          {/* Voice Briefing */}
          <div className="relative" ref={voiceRef}>
            <button
              type="button"
              onClick={() => setIsVoiceMenuOpen((v) => !v)}
              title={isSpeaking ? 'Audio controls' : 'Voice Briefing'}
              className={`px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isSpeaking
                  ? 'bg-forest-800 text-limeaccent-400 border-forest-700 shadow-sm'
                  : 'bg-white border-sage-200 text-sage-700 hover:bg-sage-50 hover:text-forest-800'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
              <span className="hidden sm:inline">
                {isSpeaking ? (language === 'ta' ? 'நிறுத்து' : 'Stop') : language === 'ta' ? 'குரல்' : 'Voice'}
              </span>
            </button>

            {isVoiceMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-elevated border border-sage-200 py-1.5 z-50 animate-fade-up">
                <div className="px-3.5 py-1.5 text-[10px] font-bold text-sage-400 uppercase tracking-wider border-b border-sage-100">
                  {isSpeaking
                    ? language === 'ta'
                      ? 'குரல் கட்டுப்பாடுகள்'
                      : 'Audio controls'
                    : language === 'ta'
                      ? 'குரல் வழிகாட்டி'
                      : 'Audio briefing'}
                </div>
                {isSpeaking ? (
                  <>
                    <button
                      type="button"
                      onClick={() => (isPaused ? resumeSpeaking() : pauseSpeaking())}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-sage-800 hover:bg-sage-50 flex items-center justify-between"
                    >
                      <span>
                        {isPaused
                          ? language === 'ta'
                            ? 'தொடரவும்'
                            : 'Resume'
                          : language === 'ta'
                            ? 'இடைநிறுத்து'
                            : 'Pause'}
                      </span>
                      {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-600" /> : <Pause className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setIsVoiceMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center justify-between"
                    >
                      <span>{language === 'ta' ? 'குரலை நிறுத்து' : 'Stop speaking'}</span>
                      <VolumeX className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                <button
                  type="button"
                  onClick={() => {
                    setIsVoiceMenuOpen(false);
                    speakText(createDashboardBriefing(complaints, farmerProfile.primaryCrop || '', 'ta'), 'ta');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-sage-800 hover:bg-sage-50 flex items-center justify-between"
                >
                  <span>தமிழ் குரல் (Tamil)</span>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsVoiceMenuOpen(false);
                    speakText(createDashboardBriefing(complaints, farmerProfile.primaryCrop || '', 'en'), 'en');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-sage-800 hover:bg-sage-50 flex items-center justify-between"
                >
                  <span>English Voice</span>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Language Switcher */}
          <div className="flex items-center bg-sage-100 p-0.5 rounded-xl border border-sage-200">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 ${
                language === 'en'
                  ? 'bg-white text-forest-800 shadow-xs'
                  : 'text-sage-600 hover:text-forest-800'
              }`}
            >
              <Globe className="w-3 h-3 hidden sm:inline text-emerald-600" />
              <span>EN</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                language === 'ta'
                  ? 'bg-forest-800 text-white shadow-xs'
                  : 'text-sage-600 hover:text-forest-800'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotificationsOpen((v) => !v)}
              aria-label="Notifications"
              className="relative p-2 rounded-xl border border-sage-200 bg-white hover:bg-sage-50 text-sage-700 hover:text-forest-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-elevated border border-sage-200 overflow-hidden z-50 animate-fade-up">
                <div className="px-4 py-3 bg-sage-50 border-b border-sage-200 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-sage-900">
                      {language === 'ta' ? 'அறிவிப்புகள் & நிலை' : 'Live Activity & Alerts'}
                    </h4>
                    <p className="text-[11px] text-sage-500">
                      {pendingCount} {language === 'ta' ? 'புகார்கள் கவனம் தேவை' : 'pending civic tasks'}
                    </p>
                  </div>
                  <Link
                    href="/ruralfix"
                    onClick={() => setIsNotificationsOpen(false)}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                  >
                    {language === 'ta' ? 'அனைத்தும்' : 'View All'}
                  </Link>
                </div>

                <div className="divide-y divide-sage-100 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => setIsNotificationsOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-sage-50/70 transition-colors"
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          n.type === 'alert'
                            ? 'bg-rose-50 text-rose-600'
                            : n.type === 'warning'
                            ? 'bg-amber-50 text-amber-600'
                            : n.type === 'success'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-sage-100 text-forest-800'
                        }`}
                      >
                        {n.type === 'alert' || n.type === 'warning' ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : n.type === 'success' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-sage-900 line-clamp-1">{n.title}</p>
                        <p className="text-[11px] text-sage-500 line-clamp-1 mt-0.5">{n.meta}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Authenticated User Profile Menu (Replaces Demo Switcher) */}
          {firebaseUser ? <div className="relative hidden md:block" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileOpen((v) => !v)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-sage-200 bg-sage-50 hover:bg-sage-100 text-xs font-semibold text-sage-900 transition-colors"
            >
              <span className="w-5 h-5 rounded-md bg-white border border-sage-200 flex items-center justify-center">
                {activeRoleObj.icon}
              </span>
              <span className="max-w-[120px] truncate">
                {userProfile?.fullName || (language === 'ta' ? activeRoleObj.labelTa : activeRoleObj.labelEn)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-sage-500" />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-elevated border border-sage-200 overflow-hidden z-50 animate-fade-up">
                <div className="p-4 bg-sage-50 border-b border-sage-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sage-900 truncate">
                      {userProfile?.fullName || 'Authenticated User'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-forest-800 text-limeaccent-400 text-[10px] font-bold uppercase">
                      {role}
                    </span>
                  </div>
                  <p className="text-[11px] text-sage-500 font-mono truncate">
                    {userProfile?.email || firebaseUser?.email}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold pt-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {firebaseUser?.emailVerified ? 'Verified Firebase Session' : 'Verification Pending'}
                    </span>
                  </div>
                </div>

                <div className="p-2 space-y-1 text-xs">
                  <Link
                    href={getDefaultRouteForRole(role)}
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sage-800 hover:bg-sage-50 font-semibold"
                  >
                    {activeRoleObj.icon}
                    <span>My Role Dashboard</span>
                  </Link>

                  {!hasGoogleLinked && firebaseUser && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await linkGoogleToCurrentUser();
                          setLinkStatusMsg('Google account linked!');
                        } catch (err: any) {
                          setLinkStatusMsg(err?.message || 'Link failed.');
                        }
                      }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sage-800 hover:bg-sage-50 font-semibold"
                    >
                      <Link2 className="w-4 h-4 text-emerald-600" />
                      <span>Link Google Account</span>
                    </button>
                  )}

                  {linkStatusMsg && (
                    <p className="px-3 py-1 text-[11px] text-emerald-700 font-semibold">
                      {linkStatusMsg}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setIsProfileOpen(false);
                      await logout();
                      router.replace('/');
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-rose-700 hover:bg-rose-50 font-bold"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div> : null}

          {/* Primary Report CTA */}
          <button
            type="button"
            onClick={onOpenReportModal}
            className="flex items-center gap-1.5 bg-forest-800 hover:bg-forest-700 text-white px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-limeaccent-400" />
            <span className="hidden sm:inline">{t('reportIssueBtn')}</span>
            <span className="sm:hidden">{language === 'ta' ? 'புகார்' : 'Report'}</span>
          </button>
        </div>
      </div>

      <UserGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onOpenReportModal={onOpenReportModal}
      />
      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        mode={voiceModalMode}
        onClose={() => setIsVoiceAssistantOpen(false)}
      />
    </header>
  );
};
