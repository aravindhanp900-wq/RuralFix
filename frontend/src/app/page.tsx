'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useApp } from '../context/AppContext';
import { VillageQuickActionGrid } from '../components/VillageQuickActionGrid';
import { InteractiveGisMap } from '../components/InteractiveGisMap';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { StatusBadge, SeverityBadge } from '../components/ui/StatusBadge';
import { createDashboardBriefing } from '../services/voiceService';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import {
  Wrench,
  CheckCircle2,
  Clock,
  TrendingUp,
  Sparkles,
  MapPin,
  ArrowUpRight,
  Volume2,
  CloudRain,
  Droplet,
  Wind,
  Megaphone,
  Activity,
  Sprout,
  ShieldCheck,
  Calendar,
  PlusCircle,
} from 'lucide-react';

export default function DashboardPage() {
  const {
    complaints,
    workers,
    farmerProfile,
    weather,
    mandiPrices,
    language,
    t,
    speakText,
    isSpeaking,
    stopSpeaking,
    openReportModal,
    role,
  } = useApp();

  const totalComplaints = complaints.length;
  const pendingComplaints = complaints.filter(
    (c) => c.status === 'reported' || c.status === 'assigned'
  ).length;
  const inProgressComplaints = complaints.filter((c) => c.status === 'in_progress').length;
  const resolvedComplaints = complaints.filter((c) => c.status === 'verified').length;
  const resolutionRate = totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0;

  const topMandiGainer = mandiPrices.reduce(
    (prev, curr) => (curr.priceChange24h > prev.priceChange24h ? curr : prev),
    mandiPrices[0]
  );
  const verifiedComplaintSample = complaints.find((c) => c.status === 'verified' && c.photoAfter);

  const weeklyResolutionData = useMemo(
    () => [
      { day: 'Mon', reported: 4, resolved: 3 },
      { day: 'Tue', reported: 6, resolved: 5 },
      { day: 'Wed', reported: 3, resolved: 4 },
      { day: 'Thu', reported: 7, resolved: 6 },
      { day: 'Fri', reported: 5, resolved: 5 },
      { day: 'Sat', reported: 4, resolved: 6 },
      { day: 'Sun', reported: totalComplaints, resolved: resolvedComplaints },
    ],
    [totalComplaints, resolvedComplaints]
  );

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    complaints.forEach((c) => {
      counts[c.category] = (counts[c.category] || 0) + 1;
    });
    return [
      { name: 'Lights', count: counts['street_light'] || 0 },
      { name: 'Roads', count: counts['road_pothole'] || 0 },
      { name: 'Water', count: counts['water_supply'] || 0 },
      { name: 'Drain', count: counts['drainage'] || 0 },
      { name: 'Other', count: (counts['public_toilet'] || 0) + (counts['school_building'] || 0) + (counts['power_grid'] || 0) + (counts['other'] || 0) },
    ];
  }, [complaints]);

  const roleGreeting: Record<string, { en: string; ta: string }> = {
    citizen: { en: 'Citizen Civic & Farm Portal', ta: 'கிராம பொதுமக்கள் & விவசாய தளம்' },
    authority: { en: 'Panchayat Officer Command', ta: 'பஞ்சாயத்து அதிகாரி கட்டுப்பாட்டு மையம்' },
    worker: { en: 'Field Maintenance Workspace', ta: 'களப்பணியாளர் பணி பலகை' },
    farmer: { en: 'Smart Cultivator Dashboard', ta: 'உழவர் வேளாண் நுண்ணறிவு பலகை' },
    admin: { en: 'Block Governance Overview', ta: 'வட்டார நிர்வாக ஒருங்கிணைப்பு' },
  };

  const recentActivities = useMemo(() => {
    return complaints.slice(0, 4).map((c) => ({
      id: c.id,
      title: c.title,
      subtitle:
        c.status === 'verified'
          ? `${c.assignedWorker?.name || 'Crew'} • Verified & closed`
          : c.assignedWorker
          ? `Assigned to ${c.assignedWorker.name}`
          : `Reported in ${c.location.village}`,
      time: new Date(c.updatedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      status: c.status,
    }));
  }, [complaints]);

  const announcements = [
    {
      id: 'ann-1',
      tag: language === 'ta' ? 'கிராம சபை' : 'Gram Sabha',
      title:
        language === 'ta'
          ? 'வருகிற வெள்ளிக்கிழமை காலை 10 மணிக்கு வார்டு 3 வளர்ச்சி ஆய்வு கூட்டம்.'
          : 'Ward 3 infrastructure review & solar streetlight audit scheduled Friday 10:00 AM.',
      tone: 'forest',
    },
    {
      id: 'ann-2',
      tag: language === 'ta' ? 'மானியம்' : 'DBT Alert',
      title:
        language === 'ta'
          ? 'PM-KISAN & சோலார் பம்ப் 70% மானிய விண்ணப்பம் ஆன்லைனில் திறந்துள்ளது.'
          : '70% Solar Pumpset capital subsidy & PM-KISAN e-KYC window open until month end.',
      tone: 'emerald',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl rf-hero-gradient text-white p-6 sm:p-8 shadow-card border border-forest-700">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="absolute right-24 -bottom-20 w-56 h-56 rounded-full bg-limeaccent-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-limeaccent-300">
              <span className="w-2 h-2 rounded-full bg-limeaccent-400 animate-pulse" />
              <span>{language === 'ta' ? roleGreeting[role]?.ta : roleGreeting[role]?.en}</span>
              <span className="text-white/40">•</span>
              <span className="text-white/90">Ammapettai Gram Panchayat</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
              {language === 'ta'
                ? 'வணக்கம்! கிராம உள்கட்டமைப்பு & ஸ்மார்ட் விவசாய தளம்'
                : 'Digital Village Infrastructure & Smart Agriculture Platform'}
            </h1>

            <p className="text-xs sm:text-sm text-sage-200 leading-relaxed">
              {language === 'ta'
                ? 'தெருவிளக்கு, குடிநீர் புகார்களை 1-கிளிக்கில் பதிவு செய்யவும், AI இலை மருத்துவர் மூலம் பயிர் நோய்களை கண்டறிந்து மண்டி விலையை உடனே அறியவும்.'
                : 'Track civic repairs from citizen report to verified proof, diagnose crop health with AI vision, and monitor live regional mandi rates.'}
            </p>
          </div>

          {/* Action Cluster */}
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={openReportModal}
              className="flex items-center gap-2 bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm shadow-sm transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('reportIssueBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeaking();
                else speakText(createDashboardBriefing(complaints, farmerProfile.primaryCrop || '', language), language);
              }}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-colors"
            >
              <Volume2 className="w-4 h-4 text-limeaccent-400" />
              <span>{language === 'ta' ? 'குரல் சுருக்கம்' : 'Voice Briefing'}</span>
            </button>
          </div>
        </div>

        {/* Weather Alert Strip */}
        {weather.activeAlert && (
          <div className="relative z-10 mt-5 px-4 py-3 rounded-2xl bg-white/10 border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-forest-950 flex items-center justify-center flex-shrink-0">
                <CloudRain className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-limeaccent-300 font-bold block">
                  {language === 'ta' ? weather.activeAlert.titleTamil : weather.activeAlert.title}
                </strong>
                <span className="text-sage-100 text-[11px]">
                  {language === 'ta' ? weather.activeAlert.actionTamil : weather.activeAlert.action}
                </span>
              </div>
            </div>
            <Link
              href="/agro"
              className="text-xs font-bold text-limeaccent-400 hover:text-limeaccent-300 whitespace-nowrap self-end sm:self-center flex items-center gap-1"
            >
              <span>{language === 'ta' ? 'வானிலை விபரம்' : 'Weather Station'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* KPI Metric Cards with Animated Numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rf-card p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sage-500">{t('statTotalComplaints')}</p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-sage-900 mt-1.5">
              <AnimatedNumber value={totalComplaints} />
            </h3>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span>100% GPS Geo-tagged</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sage-100 text-forest-800 flex items-center justify-center flex-shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sage-500">{t('statPendingComplaints')}</p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1.5">
              <AnimatedNumber value={pendingComplaints + inProgressComplaints} />
            </h3>
            <p className="text-[11px] font-semibold text-sage-500 mt-1">
              {inProgressComplaints} {language === 'ta' ? 'பணி நடக்கிறது' : 'actively repairing'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sage-500">{t('statResolvedComplaints')}</p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1.5">
              <AnimatedNumber value={resolvedComplaints} />
            </h3>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1">
              {resolutionRate}% {language === 'ta' ? 'தீர்வு விகிதம்' : 'resolution rate'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sage-500">{t('statMarketOpportunities')}</p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-forest-800 mt-1.5">
              <AnimatedNumber value={topMandiGainer.pricePerQuintal} prefix="₹" />
            </h3>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1 font-mono">
              +₹{topMandiGainer.priceChange24h} ({topMandiGainer.crop.split('(')[0].trim()})
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-limeaccent-100 border border-limeaccent-300 text-forest-800 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* 4 Quick Action Cards + Voice Bar */}
      <VillageQuickActionGrid onOpenReportModal={openReportModal} />

      {/* Interactive Analytics Charts + Weather & Announcements */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Resolution Chart */}
        <div className="lg:col-span-5 rf-card p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-sage-900">
                {language === 'ta' ? 'வாராந்திர புகார் தீர்வு போக்கு' : 'Weekly Grievance Throughput'}
              </h3>
              <p className="text-xs text-sage-500">
                {language === 'ta' ? 'பதிவான vs சரிபார்க்கப்பட்ட பணிகள்' : 'Reported vs. Verified completions'}
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sage-100 text-forest-800">
              {workers.length} Crew Active
            </span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyResolutionData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashResolvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A36A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16A36A" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashReportedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#123B2A" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#123B2A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #DCE6DE',
                    fontSize: '12px',
                    boxShadow: '0 8px 20px rgba(18,59,42,0.1)',
                  }}
                />
                <Area type="monotone" dataKey="reported" stroke="#123B2A" strokeWidth={2} fillOpacity={1} fill="url(#dashReportedGrad)" name="Reported" />
                <Area type="monotone" dataKey="resolved" stroke="#16A36A" strokeWidth={2.5} fillOpacity={1} fill="url(#dashResolvedGrad)" name="Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Bar Chart */}
        <div className="lg:col-span-4 rf-card p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-sage-900">
                {language === 'ta' ? 'பிரிவு வாரியான புகார்கள்' : 'Issues by Infrastructure Type'}
              </h3>
              <p className="text-xs text-sage-500">
                {language === 'ta' ? 'நடப்பு பஞ்சாயத்து பதிவுகள்' : 'Live panchayat distribution'}
              </p>
            </div>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #DCE6DE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#123B2A" radius={[8, 8, 0, 0]} name="Complaints" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weather & Announcements Panel */}
        <div className="lg:col-span-3 space-y-4">
          {/* Weather Card */}
          <div className="rf-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sage-500 uppercase tracking-wider">
                {language === 'ta' ? 'வானிலை' : 'Village Weather'}
              </span>
              <Link href="/agro" className="text-xs font-semibold text-emerald-700 hover:underline">
                5-Day →
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-extrabold text-forest-800 tabular-nums">{weather.temp}°C</div>
                <p className="text-xs font-medium text-sage-600 mt-0.5">
                  {language === 'ta' ? weather.conditionTamil : weather.condition}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center">
                <CloudRain className="w-6 h-6" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sage-100 text-[11px]">
              <div className="flex items-center gap-1.5 text-sage-700 font-medium">
                <Droplet className="w-3.5 h-3.5 text-sky-600" />
                <span>{weather.humidity}% Humidity</span>
              </div>
              <div className="flex items-center gap-1.5 text-sage-700 font-medium">
                <Wind className="w-3.5 h-3.5 text-emerald-600" />
                <span>{weather.windSpeed} km/h Wind</span>
              </div>
            </div>
          </div>

          {/* Important Announcements */}
          <div className="rf-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-sage-700">
                {language === 'ta' ? 'முக்கிய அறிவிப்புகள்' : 'Panchayat Notices'}
              </h3>
            </div>
            <div className="space-y-2.5">
              {announcements.map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-sage-50 border border-sage-200 space-y-1">
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-forest-800 text-limeaccent-400">
                    {a.tag}
                  </span>
                  <p className="text-[11px] font-medium text-sage-800 leading-snug">{a.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dual Module Showcase: RuralFix Civic + Agro MedKnow */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RuralFix Module Card */}
        <div className="rf-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-sage-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sage-100 text-forest-800 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-sage-900">
                  {language === 'ta' ? 'கிராம உள்கட்டமைப்பு குறைதீர்ப்பு' : 'RuralFix Infrastructure'}
                </h3>
                <p className="text-xs text-sage-500">
                  {language === 'ta' ? 'முன் / பின் சான்று & சமீபத்திய புகார்கள்' : 'Verified photo proof & recent queue'}
                </p>
              </div>
            </div>
            <Link
              href="/ruralfix"
              className="text-xs font-bold text-forest-800 bg-sage-100 hover:bg-sage-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              {language === 'ta' ? 'அனைத்தும்' : 'View All'} ({complaints.length}) →
            </Link>
          </div>

          {verifiedComplaintSample && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sage-700 truncate pr-2">
                  {verifiedComplaintSample.title}
                </span>
                <StatusBadge status="verified" language={language} />
              </div>
              <BeforeAfterSlider
                beforeImage={verifiedComplaintSample.photoBefore}
                afterImage={verifiedComplaintSample.photoAfter!}
                beforeLabel={language === 'ta' ? 'முன்பு' : 'Before'}
                afterLabel={language === 'ta' ? 'சரிசெய்தது' : 'Repaired'}
                height="h-44 sm:h-52"
              />
            </div>
          )}

          {/* Recent Complaints */}
          <div className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-sage-400">
              {language === 'ta' ? 'சமீபத்திய புகார்கள்' : 'Recent Grievances'}
            </h4>
            <div className="space-y-2">
              {complaints.slice(0, 3).map((c) => (
                <Link
                  key={c.id}
                  href="/ruralfix"
                  className="p-3 rounded-xl bg-sage-50/70 hover:bg-sage-100/80 border border-sage-200 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-forest-800 bg-white px-2 py-0.5 rounded border border-sage-200">
                        {c.id}
                      </span>
                      <SeverityBadge severity={c.severity} language={language} />
                    </div>
                    <p className="text-xs font-bold text-sage-900 truncate">{c.title}</p>
                    <p className="text-[11px] text-sage-500">
                      {c.location.village}, {c.location.district}
                    </p>
                  </div>
                  <StatusBadge status={c.status} language={language} />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-sage-100 flex items-center justify-between text-xs font-bold">
            <Link href="/ruralfix/authority" className="text-forest-800 hover:text-emerald-700">
              {language === 'ta' ? 'அதிகாரி மையம் →' : 'Authority Command →'}
            </Link>
            <Link href="/ruralfix/worker" className="text-emerald-700 hover:text-forest-800">
              {language === 'ta' ? 'பணியாளர் வேலைகள் →' : 'Field Worker Tasks →'}
            </Link>
          </div>
        </div>

        {/* Agro MedKnow + Recent Activities Card */}
        <div className="rf-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-sage-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-sage-900">
                  {language === 'ta' ? 'வேளாண் நுண்ணறிவு & செயல்பாடுகள்' : 'Agriculture Insights & Activity'}
                </h3>
                <p className="text-xs text-sage-500">
                  {language === 'ta' ? 'மண் சத்து, AI பயிர் மருத்துவர் & நேரடி நிலை' : 'Soil NPK baseline, Leaf AI & live logs'}
                </p>
              </div>
            </div>
            <Link
              href="/agro"
              className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              {language === 'ta' ? 'விவசாய மையம்' : 'Farmer Hub'} →
            </Link>
          </div>

          {/* AI Doctor Spotlight */}
          <Link
            href="/agro/disease-detect"
            className="p-4 rounded-2xl bg-forest-800 text-white flex items-center justify-between gap-4 hover:bg-forest-700 transition-colors"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-limeaccent-400">
                <Sparkles className="w-3 h-3" />
                Gemini Vision AI
              </span>
              <h4 className="text-sm font-bold">
                {language === 'ta' ? 'AI பயிர் இலை மருத்துவர்' : 'AI Crop Leaf Disease Detector'}
              </h4>
              <p className="text-[11px] text-sage-200">
                {language === 'ta'
                  ? 'இலை படம் பதிவேற்றி உடனடி இயற்கை & மருத்துவ தீர்வு பெறுங்கள்.'
                  : 'Upload leaf photo for pathogen detection & Tamil/English voice prescription.'}
              </p>
            </div>
            <span className="px-3.5 py-2 rounded-xl bg-limeaccent-400 text-forest-900 text-xs font-bold whitespace-nowrap">
              {language === 'ta' ? 'ஸ்கேன் →' : 'Scan Leaf →'}
            </span>
          </Link>

          {/* Active Soil Profile */}
          <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-sage-900">
                {language === 'ta' ? 'மண் சத்து நிலை (தஞ்சாவூர்)' : `Soil Profile (${farmerProfile.village})`}
              </span>
              <span className="font-semibold text-emerald-700 capitalize">{farmerProfile.soilType} Soil</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {[
                { label: 'N', val: farmerProfile.nitrogen },
                { label: 'P', val: farmerProfile.phosphorus },
                { label: 'K', val: farmerProfile.potassium },
                { label: 'pH', val: farmerProfile.ph },
              ].map((item) => (
                <div key={item.label} className="p-2 rounded-xl bg-white border border-sage-200">
                  <span className="text-[10px] text-sage-400 font-bold block">{item.label}</span>
                  <strong className="text-sm font-extrabold text-forest-800">{item.val}</strong>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-sage-600">
                {language === 'ta' ? 'சிறந்த பயிர்:' : 'Top Match:'}{' '}
                <strong className="text-forest-800">Paddy CO-51 (96%)</strong>
              </span>
              <Link href="/agro/recommend" className="font-bold text-emerald-700 hover:underline">
                {language === 'ta' ? 'பயிர் தேர்வு →' : 'Advisor →'}
              </Link>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sage-400">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>{language === 'ta' ? 'சமீபத்திய செயல்பாடுகள்' : 'Recent Platform Activity'}</span>
            </div>
            <div className="space-y-2">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-sage-100 last:border-none text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sage-900 truncate">{act.title}</p>
                    <p className="text-[11px] text-sage-500">{act.subtitle}</p>
                  </div>
                  <span className="text-[11px] text-sage-400 font-mono flex items-center gap-1 flex-shrink-0">
                    <Calendar className="w-3 h-3" />
                    {act.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive GIS Map Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base sm:text-lg font-bold text-sage-900">
              {language === 'ta'
                ? 'கிராம செயற்கைக்கோள் வரைபடம் – புகார்கள் & மண்டி மையங்கள்'
                : 'Village Satellite GIS Matrix – Grievances & Mandi Hubs'}
            </h2>
          </div>
          <Link
            href="/map"
            className="text-xs font-bold text-forest-800 hover:text-emerald-700 flex items-center gap-1"
          >
            <span>{language === 'ta' ? 'முழு வரைபடம்' : 'Full Map View'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <InteractiveGisMap heightClass="h-[440px]" />
      </section>
    </div>
  );
}
