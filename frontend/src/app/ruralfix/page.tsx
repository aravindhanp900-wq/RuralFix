'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Complaint, ComplaintStatus } from '../../types';
import { BeforeAfterSlider } from '../../components/BeforeAfterSlider';
import { ComplaintModal } from '../../components/ComplaintModal';
import { StatusBadge, SeverityBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  Wrench,
  Search,
  PlusCircle,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  Car,
  Droplet,
  Trash2,
  School,
  Volume2,
  Zap,
  Building2,
  Calendar,
  UserCheck,
  Package,
} from 'lucide-react';

export default function RuralFixPage() {
  const { complaints, language, speakText } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [activeComplaint, setActiveComplaint] = useState<Complaint | null>(complaints[0] || null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [trackingInput, setTrackingInput] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);

  // Keep activeComplaint synced when complaints list updates
  useEffect(() => {
    if (!activeComplaint && complaints.length > 0) {
      setActiveComplaint(complaints[0]);
      return;
    }
    if (activeComplaint) {
      const updated = complaints.find((c) => c.id === activeComplaint.id);
      if (updated) setActiveComplaint(updated);
    }
  }, [complaints, activeComplaint]);

  const filtered = complaints.filter((c) => {
    const matchesSearch =
      c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.location.village.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.location.district.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || c.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleTrackSubmit = (e?: React.FormEvent, customId?: string) => {
    if (e) e.preventDefault();
    setTrackingError(null);
    const idToSearch = (customId || trackingInput).trim().toLowerCase();
    if (!idToSearch) return;
    const found = complaints.find((c) => c.id.toLowerCase() === idToSearch);
    if (found) {
      setActiveComplaint(found);
      setTrackingInput(found.id);
    } else {
      setTrackingError(
        language === 'ta'
          ? `புகார் எண் "${customId || trackingInput}" கிடைக்கவில்லை. (எ.கா: RF-2026-101)`
          : `Complaint ID "${customId || trackingInput}" not found. Try RF-2026-101 or RF-2026-102.`
      );
    }
  };

  const getStepState = (targetStep: ComplaintStatus, currentStatus: ComplaintStatus) => {
    const order: ComplaintStatus[] = ['reported', 'assigned', 'in_progress', 'repaired', 'verified'];
    const targetIdx = order.indexOf(targetStep);
    const currentIdx = order.indexOf(currentStatus);
    if (currentIdx > targetIdx) return 'completed';
    if (currentIdx === targetIdx) return 'current';
    return 'upcoming';
  };

  const categoryIcons: Record<string, { icon: React.ReactNode; labelTa: string; labelEn: string }> = {
    street_light: { icon: <Lightbulb className="w-4 h-4 text-amber-600" />, labelTa: 'தெரு விளக்கு', labelEn: 'Street Light' },
    road_pothole: { icon: <Car className="w-4 h-4 text-rose-600" />, labelTa: 'சாலை / பள்ளம்', labelEn: 'Road / Pothole' },
    water_supply: { icon: <Droplet className="w-4 h-4 text-sky-600" />, labelTa: 'குடிநீர் பைப்', labelEn: 'Water Supply' },
    drainage: { icon: <Trash2 className="w-4 h-4 text-emerald-600" />, labelTa: 'சாக்கடை', labelEn: 'Drainage' },
    public_toilet: { icon: <Wrench className="w-4 h-4 text-forest-700" />, labelTa: 'பொது கழிப்பறை', labelEn: 'Public Toilet' },
    school_building: { icon: <School className="w-4 h-4 text-indigo-600" />, labelTa: 'கிராமப் பள்ளி', labelEn: 'School' },
    power_grid: { icon: <Zap className="w-4 h-4 text-amber-600" />, labelTa: 'மின்சாரம்', labelEn: 'Electricity' },
    other: { icon: <AlertTriangle className="w-4 h-4 text-sage-600" />, labelTa: 'பிற', labelEn: 'Other' },
  };

  const playTrackerStatusAudio = () => {
    if (!activeComplaint) return;
    const msgTa = `புகார் எண் ${activeComplaint.id}. தற்போதைய நிலை: ${
      activeComplaint.status === 'verified'
        ? 'பஞ்சாயத்து அதிகாரியால் சரிபார்க்கப்பட்டது.'
        : activeComplaint.status === 'repaired'
        ? 'பழுது பார்க்கப்பட்டது.'
        : 'பணி நடந்து வருகிறது.'
    }`;
    const msgEn = `Complaint ID ${activeComplaint.id}. Current status is ${activeComplaint.status.replace('_', ' ')}. Location ${activeComplaint.location.address}.`;
    speakText(language === 'ta' ? msgTa : msgEn, language);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Wrench className="w-3.5 h-3.5 text-emerald-600" />
            <span>{language === 'ta' ? 'கிராம குறைதீர்ப்பு போர்ட்டல்' : 'Village Grievance Redressal'}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta' ? 'புகார் பதிவு & நேரடி கண்காணிப்பு' : 'Civic Complaints & Live Tracker'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'உங்கள் புகார் எண்ணை உள்ளிட்டு சரிசெய்யும் நிலையை மற்றும் முன்/பின் படங்களைப் பார்க்கலாம்.'
              : 'Track village grievances with step-by-step progress, worker assignment, and Before/After photo proof.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsReportModalOpen(true)}
          className="bg-forest-800 hover:bg-forest-700 text-white px-5 py-3 rounded-xl text-xs sm:text-sm font-bold shadow-sm flex items-center gap-2 self-start sm:self-center transition-colors"
        >
          <PlusCircle className="w-4 h-4 text-limeaccent-400" />
          <span>{language === 'ta' ? 'புதிய புகார் பதிவு' : 'Register New Complaint'}</span>
        </button>
      </div>

      {/* Complaint ID Search Banner */}
      <div className="rf-hero-gradient text-white p-6 rounded-3xl shadow-card border border-forest-700 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {language === 'ta' ? 'புகார் எண் மூலம் நிலை அறிதல்' : 'Instant Complaint ID Lookup'}
            </h2>
            <p className="text-xs text-sage-200">
              {language === 'ta' ? 'எடுத்துக்காட்டு: RF-2026-101, RF-2026-102' : 'Example IDs: RF-2026-101, RF-2026-102, RF-2026-103'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {complaints.slice(0, 3).map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleTrackSubmit(undefined, sample.id)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-mono font-bold text-limeaccent-300 transition-colors"
              >
                {sample.id}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(e) => handleTrackSubmit(e)} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-sage-300 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="e.g. RF-2026-101"
              value={trackingInput}
              onChange={(e) => {
                setTrackingInput(e.target.value);
                if (trackingError) setTrackingError(null);
              }}
              className="w-full bg-white/10 border border-white/25 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-sage-300 focus:outline-none focus:ring-2 focus:ring-limeaccent-400 font-mono font-bold tracking-wider"
            />
          </div>
          <button
            type="submit"
            className="bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-bold px-7 py-3 rounded-xl text-xs sm:text-sm transition-colors flex-shrink-0"
          >
            {language === 'ta' ? 'நிலையை காண்க' : 'Track Status'}
          </button>
        </form>

        {trackingError && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-400/40 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0" />
            <span>{trackingError}</span>
          </div>
        )}
      </div>

      {/* Selected Complaint Details & Timeline */}
      {activeComplaint && (
        <div className="rf-card p-6 sm:p-7 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-sage-100 pb-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-forest-800 bg-sage-100 px-3 py-1 rounded-lg border border-sage-200">
                  {activeComplaint.id}
                </span>
                <SeverityBadge severity={activeComplaint.severity} language={language} />
                <StatusBadge status={activeComplaint.status} language={language} size="md" />
                <button
                  type="button"
                  onClick={playTrackerStatusAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 hover:bg-sage-200 text-forest-800 text-xs font-semibold transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{language === 'ta' ? 'குரலில் கேள்' : 'Listen'}</span>
                </button>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-sage-900">
                {activeComplaint.title}
              </h2>
              <p className="text-xs text-sage-600 leading-relaxed max-w-2xl">
                {activeComplaint.description}
              </p>
              <p className="text-xs text-sage-600 flex items-center gap-1.5 font-medium">
                <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  {activeComplaint.location.address}, {activeComplaint.location.village},{' '}
                  {activeComplaint.location.district}
                </span>
              </p>
            </div>

            <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 text-xs text-sage-500 flex-shrink-0">
              <span className="flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                {language === 'ta' ? 'பதிவு நாள்:' : 'Reported:'}{' '}
                {new Date(activeComplaint.createdAt).toLocaleDateString('en-IN')}
              </span>
              <span className="font-mono text-[11px] bg-sage-50 px-2.5 py-1 rounded-lg border border-sage-200">
                GPS: {activeComplaint.location.lat.toFixed(4)}, {activeComplaint.location.lng.toFixed(4)}
              </span>
            </div>
          </div>

          {/* 5-Stage Visual Timeline */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-sage-400">
              {language === 'ta' ? 'பணி முன்னேற்ற நிலை' : 'Complaint Resolution Timeline'}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { key: 'reported' as ComplaintStatus, num: 1, labelTa: 'பதிவானது', labelEn: 'Reported', subTa: 'புகார் பெறப்பட்டது', subEn: 'Logged with GPS' },
                { key: 'assigned' as ComplaintStatus, num: 2, labelTa: 'நியமனம்', labelEn: 'Assigned', subTa: 'பணியாளர் நியமனம்', subEn: 'Crew Dispatched' },
                { key: 'in_progress' as ComplaintStatus, num: 3, labelTa: 'பழுதுபார்ப்பு', labelEn: 'In Progress', subTa: 'வேலை நடக்கிறது', subEn: 'On-site Repair' },
                { key: 'repaired' as ComplaintStatus, num: 4, labelTa: 'சரிசெய்தது', labelEn: 'Repaired', subTa: 'படம் பதிவேற்றம்', subEn: 'Proof Uploaded' },
                { key: 'verified' as ComplaintStatus, num: 5, labelTa: 'சரிபார்ப்பு', labelEn: 'Verified', subTa: 'அதிகாரி சான்று', subEn: 'Audit Approved' },
              ].map((step) => {
                const state = getStepState(step.key, activeComplaint.status);
                return (
                  <div
                    key={step.key}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      state === 'completed'
                        ? 'bg-emerald-50/70 border-emerald-200 text-forest-800'
                        : state === 'current'
                        ? 'bg-forest-800 border-forest-700 text-white shadow-sm'
                        : 'bg-sage-50 border-sage-200 text-sage-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                          state === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : state === 'current'
                            ? 'bg-limeaccent-400 text-forest-900'
                            : 'bg-sage-200 text-sage-500'
                        }`}
                      >
                        {state === 'completed' ? '✓' : step.num}
                      </span>
                      <span className="text-xs font-bold">
                        {language === 'ta' ? step.labelTa : step.labelEn}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] truncate ${
                        state === 'current' ? 'text-sage-200' : 'opacity-80'
                      }`}
                    >
                      {language === 'ta' ? step.subTa : step.subEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Photo Comparison & Metadata */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-2.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-sage-400">
                {language === 'ta' ? 'பழுதுபார்ப்பு புகைப்பட சான்று' : 'Visual Evidence & Before/After Comparison'}
              </h4>

              {activeComplaint.photoAfter ? (
                <div className="space-y-1.5">
                  <BeforeAfterSlider
                    beforeImage={activeComplaint.photoBefore}
                    afterImage={activeComplaint.photoAfter}
                    beforeLabel={language === 'ta' ? 'முன்பு (Before)' : 'Before'}
                    afterLabel={language === 'ta' ? 'பின்பு (After)' : 'After'}
                    height="h-64 sm:h-72"
                  />
                  <p className="text-[11px] text-emerald-700 font-semibold text-center">
                    {language === 'ta'
                      ? 'நடுவில் உள்ள கோட்டை நகர்த்தி முன்/பின் நிலையை ஒப்பிடவும்'
                      : 'Drag slider handle to inspect Before vs. After repair condition'}
                  </p>
                </div>
              ) : (
                <div className="relative h-64 sm:h-72 rounded-2xl overflow-hidden border border-sage-200 bg-forest-950">
                  <img
                    src={activeComplaint.photoBefore}
                    alt={activeComplaint.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-amber-500 text-forest-950 text-[11px] font-bold px-3 py-1 rounded-lg">
                    {language === 'ta' ? 'பதிவு செய்த படம்' : 'Reported Photo'}
                  </span>
                  <div className="absolute bottom-3 inset-x-3 bg-forest-950/80 backdrop-blur-xs text-white text-xs py-2 px-3 rounded-xl text-center font-medium">
                    {language === 'ta'
                      ? 'பணியாளர் சரிசெய்து பின்பு புகைப்படம் பதிவேற்றுவார்.'
                      : 'After-repair photo will appear here once field crew completes repair.'}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-3">
                <h4 className="font-bold text-sage-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>{language === 'ta' ? 'துறை & பணியாளர் விபரம்' : 'Department & Assignment'}</span>
                </h4>

                <div className="flex justify-between py-1.5 border-b border-sage-200">
                  <span className="text-sage-500">{language === 'ta' ? 'புகார்தாரர்:' : 'Reported By:'}</span>
                  <span className="font-semibold text-sage-900">{activeComplaint.reportedBy.name}</span>
                </div>

                <div className="flex justify-between py-1.5 border-b border-sage-200">
                  <span className="text-sage-500">{language === 'ta' ? 'பஞ்சாயத்து:' : 'Panchayat:'}</span>
                  <span className="font-semibold text-forest-800">{activeComplaint.location.panchayat}</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-sage-200">
                  <span className="text-sage-500">{language === 'ta' ? 'பணியாளர்:' : 'Assigned Crew:'}</span>
                  <span className="font-semibold text-sage-900 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {activeComplaint.assignedWorker?.name || (language === 'ta' ? 'நியமிக்கப்படவில்லை' : 'Pending Assignment')}
                  </span>
                </div>

                {activeComplaint.repairNotes && (
                  <div className="pt-1 space-y-1">
                    <span className="text-sage-500 block">{language === 'ta' ? 'பழுதுபார்ப்பு குறிப்பு:' : 'Repair Notes:'}</span>
                    <p className="p-3 rounded-xl bg-white border border-sage-200 text-sage-800 font-medium leading-relaxed">
                      {activeComplaint.repairNotes}
                    </p>
                  </div>
                )}

                {activeComplaint.materialsUsed && activeComplaint.materialsUsed.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <span className="text-sage-500 flex items-center gap-1">
                      <Package className="w-3.5 h-3.5" />
                      {language === 'ta' ? 'பயன்படுத்திய பொருட்கள்:' : 'Materials Logged:'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeComplaint.materialsUsed.map((m, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-white border border-sage-200 text-[11px] font-semibold text-sage-800"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {activeComplaint.status === 'verified' && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-forest-900 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5 text-forest-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      {language === 'ta' ? 'பஞ்சாயத்து அதிகாரி சரிபார்த்தார்' : 'Officially Verified & Closed'}
                    </span>
                    <span className="text-amber-500 font-bold">
                      {'★'.repeat(activeComplaint.citizenRating || 5)}
                    </span>
                  </div>
                  <p className="text-xs text-sage-700 italic">
                    &ldquo;{activeComplaint.citizenFeedback || 'Work completed and verified on site.'}&rdquo;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Registry & Filters */}
      <div className="rf-card p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-sage-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-sage-900">
              {language === 'ta' ? 'கிராம புகார்கள் பட்டியல்' : 'Village Complaints Registry'} ({filtered.length})
            </h3>
            <p className="text-xs text-sage-500">
              {language === 'ta'
                ? 'புகாரைத் தேர்வு செய்து அதன் முழு விபரத்தையும் பார்க்கலாம்.'
                : 'Filter by category or status and click any card to inspect its timeline.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-sage-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={language === 'ta' ? 'தேடுக (ஊர், எண்)...' : 'Search ID, village...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-sage-200 bg-sage-50 text-sage-800 focus:outline-none"
            >
              <option value="all">{language === 'ta' ? 'அனைத்து வகைகள்' : 'All Categories'}</option>
              {Object.entries(categoryIcons).map(([key, info]) => (
                <option key={key} value={key}>
                  {language === 'ta' ? info.labelTa : info.labelEn}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-sage-200 bg-sage-50 text-sage-800 focus:outline-none"
            >
              <option value="all">{language === 'ta' ? 'அனைத்து நிலைகள்' : 'All Statuses'}</option>
              <option value="reported">{language === 'ta' ? 'பதிவானது' : 'Reported'}</option>
              <option value="assigned">{language === 'ta' ? 'நியமனம்' : 'Assigned'}</option>
              <option value="in_progress">{language === 'ta' ? 'பணி நடக்கிறது' : 'In Progress'}</option>
              <option value="repaired">{language === 'ta' ? 'சரிசெய்தது' : 'Repaired'}</option>
              <option value="verified">{language === 'ta' ? 'சரிபார்க்கப்பட்டது' : 'Verified'}</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title={language === 'ta' ? 'புகார்கள் எதுவும் கிடைக்கவில்லை' : 'No matching complaints found'}
            description={
              language === 'ta'
                ? 'தேடல் அல்லது வடிகட்டிகளை மாற்றி மீண்டும் முயற்சிக்கவும்.'
                : 'Adjust your search keyword, category, or status filter to see records.'
            }
            actionLabel={language === 'ta' ? 'வடிகட்டிகளை நீக்கு' : 'Reset Filters'}
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedStatus('all');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((c) => {
              const isSelected = activeComplaint?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleTrackSubmit(undefined, c.id)}
                  className={`p-4 rounded-2xl border text-left transition-all space-y-2.5 ${
                    isSelected
                      ? 'bg-sage-50 border-forest-800 ring-2 ring-emerald-600/20 shadow-xs'
                      : 'bg-white border-sage-200 hover:border-sage-300 hover:bg-sage-50/60'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-mono font-bold text-[11px] text-forest-800 bg-sage-100 px-2.5 py-0.5 rounded-md border border-sage-200">
                      {c.id}
                    </span>
                    <StatusBadge status={c.status} language={language} />
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-sage-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      {categoryIcons[c.category]?.icon || <Wrench className="w-4 h-4 text-sage-600" />}
                    </span>
                    <h4 className="font-bold text-xs sm:text-sm text-sage-900 line-clamp-2 leading-snug">
                      {c.title}
                    </h4>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-sage-500 pt-1 border-t border-sage-100">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{c.location.village}, {c.location.district}</span>
                    </span>
                    <SeverityBadge severity={c.severity} language={language} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ComplaintModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onTrackComplaint={(id) => handleTrackSubmit(undefined, id)}
      />
    </div>
  );
}
