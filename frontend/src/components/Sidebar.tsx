'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { isRoleAuthorizedForPath } from '../services/firebase/rbac';
import { BrandLogo } from './ui/BrandLogo';
import { UserRole } from '../types';
import {
  LayoutDashboard,
  Wrench,
  Building2,
  HardHat,
  Tractor,
  Stethoscope,
  Sparkles,
  TrendingUp,
  Award,
  MapPin,
  Bot,
  FileText,
  PhoneCall,
  ChevronLeft,
  ChevronRight,
  X,
  UserCheck,
  Layers,
  Lock,
  LogOut,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { complaints, language } = useApp();
  const { firebaseUser, userProfile, role, logout } = useAuth();

  const pendingComplaintsCount = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'assigned'
  ).length;
  const readyToVerifyCount = complaints.filter((c) => c.status === 'repaired').length;

  const navSections = [
    {
      titleEn: 'Overview',
      titleTa: 'முதன்மை',
      items: [
        {
          href: '/',
          labelEn: 'Dashboard',
          labelTa: 'முகப்பு பலகை',
          icon: <LayoutDashboard className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          href: '/map',
          labelEn: 'Village GIS Map',
          labelTa: 'கிராம வரைபடம்',
          icon: <MapPin className="w-[18px] h-[18px]" />,
          badge: language === 'ta' ? 'நேரலை' : 'Live',
          badgeTone: 'emerald',
        },
      ],
    },
    {
      titleEn: 'RuralFix Civic',
      titleTa: 'கிராம குறைதீர்ப்பு',
      items: [
        {
          href: '/ruralfix',
          labelEn: 'Grievances & Track',
          labelTa: 'புகார்கள் & நிலை',
          icon: <Wrench className="w-[18px] h-[18px]" />,
          badge: pendingComplaintsCount > 0 ? `${pendingComplaintsCount}` : null,
          badgeTone: 'amber',
        },
        {
          href: '/ruralfix/authority',
          labelEn: 'Authority Hub',
          labelTa: 'பஞ்சாயத்து அதிகாரி',
          icon: <Building2 className="w-[18px] h-[18px]" />,
          badge: readyToVerifyCount > 0 ? `${readyToVerifyCount}` : null,
          badgeTone: 'forest',
          highlightForRole: 'authority' as UserRole,
        },
        {
          href: '/ruralfix/worker',
          labelEn: 'Worker Tasks',
          labelTa: 'களப்பணியாளர்',
          icon: <HardHat className="w-[18px] h-[18px]" />,
          badge: null,
          highlightForRole: 'worker' as UserRole,
        },
      ],
    },
    {
      titleEn: 'Agro MedKnow',
      titleTa: 'வேளாண் வழிகாட்டி',
      items: [
        {
          href: '/agro',
          labelEn: 'Farmer & Weather',
          labelTa: 'விவசாய மையம்',
          icon: <Tractor className="w-[18px] h-[18px]" />,
          badge: null,
          highlightForRole: 'farmer' as UserRole,
        },
        {
          href: '/agro/disease-detect',
          labelEn: 'AI Leaf Doctor',
          labelTa: 'AI இலை மருத்துவர்',
          icon: <Stethoscope className="w-[18px] h-[18px]" />,
          badge: 'AI',
          badgeTone: 'lime',
        },
        {
          href: '/agro/recommend',
          labelEn: 'Crop Soil Advisor',
          labelTa: 'மண் & பயிர் தேர்வு',
          icon: <Sparkles className="w-[18px] h-[18px]" />,
          badge: null,
        },
        {
          href: '/agro/market',
          labelEn: 'Mandi Prices',
          labelTa: 'மண்டி விலை',
          icon: <TrendingUp className="w-[18px] h-[18px]" />,
          badge: language === 'ta' ? 'இன்று' : 'Spot',
          badgeTone: 'emerald',
        },
        {
          href: '/agro/schemes',
          labelEn: 'Govt Schemes',
          labelTa: 'அரசு திட்டங்கள்',
          icon: <Award className="w-[18px] h-[18px]" />,
          badge: 'DBT',
          badgeTone: 'sage',
        },
      ],
    },
    {
      titleEn: 'AI & Governance',
      titleTa: 'AI & அறிக்கை',
      items: [
        {
          href: '/ai-assistant',
          labelEn: 'AgroBot AI Chat',
          labelTa: 'உழவன் தோழன் AI',
          icon: <Bot className="w-[18px] h-[18px]" />,
          badge: language === 'ta' ? 'குரல்' : 'Voice',
          badgeTone: 'lime',
        },
        {
          href: '/reports',
          labelEn: 'Audit Reports',
          labelTa: 'தணிக்கை அறிக்கை',
          icon: <FileText className="w-[18px] h-[18px]" />,
          badge: 'PDF',
          badgeTone: 'sage',
        },
        {
          href: '/admin',
          labelEn: 'Admin Console',
          labelTa: 'நிர்வாகி மையம்',
          icon: <Lock className="w-[18px] h-[18px]" />,
          badge: 'RBAC',
          badgeTone: 'forest',
          highlightForRole: 'admin' as UserRole,
        },
      ],
    },
  ];

  const roleMeta: Record<UserRole, { labelEn: string; labelTa: string; icon: React.ReactNode }> = {
    citizen: { labelEn: 'Village Citizen', labelTa: 'பொதுமக்கள்', icon: <UserCheck className="w-4 h-4 text-emerald-600" /> },
    authority: { labelEn: 'Panchayat Officer', labelTa: 'பஞ்சாயத்து அதிகாரி', icon: <Building2 className="w-4 h-4 text-forest-800" /> },
    worker: { labelEn: 'Field Worker', labelTa: 'களப்பணியாளர்', icon: <HardHat className="w-4 h-4 text-amber-600" /> },
    farmer: { labelEn: 'Cultivator / Farmer', labelTa: 'விவசாயி', icon: <Tractor className="w-4 h-4 text-emerald-600" /> },
    admin: { labelEn: 'System Admin', labelTa: 'நிர்வாகி', icon: <Layers className="w-4 h-4 text-forest-700" /> },
  };

  const getBadgeStyle = (tone: string | undefined, isActive: boolean) => {
    if (isActive) return 'bg-limeaccent-400 text-forest-900 font-bold';
    switch (tone) {
      case 'lime':
        return 'bg-limeaccent-100 text-forest-800 border border-limeaccent-300 font-bold';
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold';
      case 'amber':
        return 'bg-amber-50 text-amber-800 border border-amber-200 font-bold';
      case 'forest':
        return 'bg-forest-800 text-white font-bold';
      default:
        return 'bg-sage-100 text-sage-700 border border-sage-200 font-semibold';
    }
  };

  const renderSidebarContent = (isMobileDrawer = false) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-white border-r border-sage-200">
        {/* Top Brand + Collapse */}
        <div
          className={`flex items-center ${
            isCompact ? 'justify-center px-2' : 'justify-between px-4'
          } h-16 border-b border-sage-100 flex-shrink-0`}
        >
          <Link href="/" onClick={isMobileDrawer ? onCloseMobile : undefined} className="min-w-0">
            <BrandLogo compact={isCompact} />
          </Link>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-2 rounded-xl text-sage-600 hover:bg-sage-100 hover:text-forest-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-sage-500 hover:text-forest-800 hover:bg-sage-100 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {isCompact && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              className="p-1.5 rounded-lg text-sage-500 hover:text-forest-800 hover:bg-sage-100 border border-sage-200 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Links (Filtered by Authorized Role) */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navSections.map((section, idx) => {
            const visibleItems = section.items.filter((item) =>
              isRoleAuthorizedForPath(role, item.href)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={idx} className="space-y-1">
                {!isCompact ? (
                  <div className="px-3 pb-1 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-sage-400">
                      {language === 'ta' ? section.titleTa : section.titleEn}
                    </span>
                  </div>
                ) : (
                  idx > 0 && <div className="mx-2 my-2 border-t border-sage-100" />
                )}

                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive = pathname === item.href;
                    const isRoleTarget = item.highlightForRole === role;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={isMobileDrawer ? onCloseMobile : undefined}
                        title={
                          isCompact
                            ? language === 'ta'
                              ? item.labelTa
                              : item.labelEn
                            : undefined
                        }
                        className={`group relative flex items-center ${
                          isCompact ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                        } rounded-xl text-[13px] font-semibold transition-all duration-150 ${
                          isActive
                            ? 'bg-forest-800 text-white shadow-sm'
                            : isRoleTarget
                            ? 'bg-sage-100/80 text-forest-800 border border-sage-200 hover:bg-sage-100'
                            : 'text-sage-700 hover:bg-sage-50 hover:text-forest-800'
                        }`}
                      >
                        {isActive && !isCompact && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-limeaccent-400" />
                        )}

                        <div className={`flex items-center ${isCompact ? '' : 'gap-2.5 min-w-0'}`}>
                          <span
                            className={`flex-shrink-0 transition-colors ${
                              isActive
                                ? 'text-limeaccent-400'
                                : 'text-sage-500 group-hover:text-emerald-600'
                            }`}
                          >
                            {item.icon}
                          </span>
                          {!isCompact && (
                            <span className="truncate">
                              {language === 'ta' ? item.labelTa : item.labelEn}
                            </span>
                          )}
                        </div>

                        {!isCompact && item.badge && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full leading-tight flex-shrink-0 ${getBadgeStyle(
                              item.badgeTone,
                              isActive
                            )}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Authenticated Profile & Sign Out */}
        <div
          className={`p-3 border-t border-sage-100 space-y-2.5 flex-shrink-0 ${
            isCompact ? 'items-center' : ''
          }`}
        >
          {!isCompact ? (
            <>
              {firebaseUser ? (
                <div className="p-3 rounded-2xl bg-sage-50 border border-sage-200 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-sage-200 flex items-center justify-center shadow-xs flex-shrink-0">
                    {roleMeta[role].icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-sage-900 truncate">
                      {userProfile?.fullName ||
                        (language === 'ta' ? roleMeta[role].labelTa : roleMeta[role].labelEn)}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-forest-800">
                        {role}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    if (isMobileDrawer) onCloseMobile();
                    await logout();
                    router.replace('/');
                  }}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-white hover:bg-rose-50 border border-sage-200 hover:border-rose-200 text-sage-700 hover:text-rose-700 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{language === 'ta' ? 'வெளியேறு' : 'Sign Out'}</span>
                </button>
                </div>
              ) : (
                <div className="px-3 py-2.5 rounded-xl bg-sage-50 border border-sage-200 text-[11px] font-semibold text-sage-600">
                  {language === 'ta' ? 'பொது அணுகல்' : 'Public dashboard · No sign-in required'}
                </div>
              )}

              <div className="px-3 py-2.5 rounded-xl bg-forest-800 text-white text-[11px] space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-limeaccent-400">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{language === 'ta' ? 'இலவச உதவி எண்கள்' : '24/7 Free Helplines'}</span>
                </div>
                <div className="flex items-center justify-between text-white/85">
                  <span>{language === 'ta' ? 'பஞ்சாயத்து' : 'Panchayat'}</span>
                  <a href="tel:18004251556" className="font-mono font-semibold text-white hover:text-limeaccent-400">
                    1800-425-1556
                  </a>
                </div>
                <div className="flex items-center justify-between text-white/85">
                  <span>{language === 'ta' ? 'கிசான்' : 'Kisan Help'}</span>
                  <a href="tel:18001801551" className="font-mono font-semibold text-white hover:text-limeaccent-400">
                    1800-180-1551
                  </a>
                </div>
              </div>
            </>
          ) : firebaseUser ? (
            <div className="flex flex-col items-center gap-2">
              <div
                title={`${userProfile?.fullName || roleMeta[role].labelEn} (${role})`}
                className="w-10 h-10 rounded-xl bg-sage-50 border border-sage-200 flex items-center justify-center"
              >
                {roleMeta[role].icon}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.replace('/');
                }}
                title="Sign Out"
                className="w-10 h-10 rounded-xl bg-sage-100 hover:bg-rose-50 text-sage-700 hover:text-rose-700 flex items-center justify-center transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden lg:block flex-shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 print-hide ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print-hide">
          <div
            className="fixed inset-0 bg-forest-950/55 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-[280px] max-w-[85vw] h-full shadow-2xl z-10 animate-fade-up">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
