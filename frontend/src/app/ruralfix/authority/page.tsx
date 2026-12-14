'use client';

import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../../../context/AppContext';
import { Complaint } from '../../../types';
import { BeforeAfterSlider } from '../../../components/BeforeAfterSlider';
import { InteractiveGisMap } from '../../../components/InteractiveGisMap';
import { AnimatedNumber } from '../../../components/ui/AnimatedNumber';
import { StatusBadge, SeverityBadge } from '../../../components/ui/StatusBadge';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Building2,
  ShieldCheck,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  MapPin,
  History,
  UserCheck,
  X,
} from 'lucide-react';

export default function AuthorityPage() {
  const {
    complaints,
    workers,
    assignWorkerToComplaint,
    verifyComplaintByAuthority,
    language,
  } = useApp();

  const [selectedComplaintForVerification, setSelectedComplaintForVerification] =
    useState<Complaint | null>(null);
  const [selectedComplaintForAssign, setSelectedComplaintForAssign] = useState<Complaint | null>(
    null
  );
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(workers[0]?.id || '');
  const [officerRating, setOfficerRating] = useState<number>(5);
  const [officerRemarks, setOfficerRemarks] = useState<string>(
    'Repairs inspected on-site. Work meets quality standard.'
  );
  const [triageSearch, setTriageSearch] = useState('');
  const [triageFilter, setTriageFilter] = useState<'all' | 'pending' | 'active' | 'verified'>('all');

  const pendingTriage = complaints.filter((c) => c.status === 'reported');
  const inProgressList = complaints.filter(
    (c) => c.status === 'assigned' || c.status === 'in_progress'
  );
  const readyToVerify = complaints.filter((c) => c.status === 'repaired');
  const verifiedList = complaints.filter((c) => c.status === 'verified');

  const filteredTriage = useMemo(() => {
    const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    return complaints
      .filter((c) => {
        const matchesQuery =
          c.id.toLowerCase().includes(triageSearch.toLowerCase()) ||
          c.title.toLowerCase().includes(triageSearch.toLowerCase()) ||
          c.location.village.toLowerCase().includes(triageSearch.toLowerCase());
        if (!matchesQuery) return false;
        if (triageFilter === 'pending') return c.status === 'reported';
        if (triageFilter === 'active') return c.status === 'assigned' || c.status === 'in_progress' || c.status === 'repaired';
        if (triageFilter === 'verified') return c.status === 'verified';
        return true;
      })
      .sort((a, b) => (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3));
  }, [complaints, triageSearch, triageFilter]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {};
    complaints.forEach((c) => {
      const label = c.category.replace('_', ' ');
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [complaints]);

  const statusPieData = [
    { name: 'Pending', value: pendingTriage.length, color: '#D97706' },
    { name: 'In Progress', value: inProgressList.length, color: '#0284C7' },
    { name: 'To Verify', value: readyToVerify.length, color: '#16A36A' },
    { name: 'Verified', value: verifiedList.length, color: '#123B2A' },
  ].filter((d) => d.value > 0);

  const activityHistory = useMemo(() => {
    return [...complaints]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 6);
  }, [complaints]);

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaintForAssign || !selectedWorkerId) return;
    assignWorkerToComplaint(selectedComplaintForAssign.id, selectedWorkerId);
    setSelectedComplaintForAssign(null);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaintForVerification) return;
    verifyComplaintByAuthority(
      selectedComplaintForVerification.id,
      officerRating,
      officerRemarks
    );
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    setSelectedComplaintForVerification(null);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800 text-limeaccent-400 text-xs font-bold mb-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Panchayat Authority Command Center</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'பஞ்சாயத்து நிர்வாக மையம் & சரிபார்ப்பு'
              : 'Authority Triage, Dispatch & Verification'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'முன்னுரிமை அடிப்படையில் பணியாளர்களை நியமித்து முன்/பின் புகைப்பட சான்றை சரிபார்க்கவும்.'
              : 'Prioritize grievances by AI severity, dispatch field crew, and audit before/after photo proof.'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-sage-200 px-4 py-2.5 rounded-xl text-xs font-bold text-forest-800 shadow-xs self-start sm:self-center">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>100% Photo Audit Enforced</span>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">Pending Triage</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-rose-600 mt-1">
              <AnimatedNumber value={pendingTriage.length} />
            </h3>
            <p className="text-[11px] text-rose-700 font-medium mt-1">Requires Dispatch</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">In-Field Repair</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-1">
              <AnimatedNumber value={inProgressList.length} />
            </h3>
            <p className="text-[11px] text-sage-500 font-medium mt-1">Crew Assigned</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">Ready to Verify</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
              <AnimatedNumber value={readyToVerify.length} />
            </h3>
            <p className="text-[11px] text-emerald-700 font-medium mt-1">Awaiting Officer Stamp</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">Verified & Closed</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-forest-800 mt-1">
              <AnimatedNumber value={verifiedList.length} />
            </h3>
            <p className="text-[11px] text-sage-500 font-medium mt-1">Archived with Proof</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sage-100 border border-sage-200 text-forest-800 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Verification Queue */}
      <div className="rf-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-sage-900">
              {language === 'ta'
                ? `சரிபார்ப்புக்கு தயாராக உள்ள பணிகள் (${readyToVerify.length})`
                : `Verification Queue – Before / After Audit (${readyToVerify.length})`}
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-forest-800 bg-sage-100 px-3 py-1 rounded-full border border-sage-200">
            Officer Sign-off Required
          </span>
        </div>

        {readyToVerify.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-6 h-6 text-emerald-600" />}
            title={language === 'ta' ? 'நிலுவை சரிபார்ப்பு இல்லை' : 'Verification Queue Clear'}
            description={
              language === 'ta'
                ? 'முடிக்கப்பட்ட அனைத்து பணிகளும் அதிகாரியால் சரிபார்க்கப்பட்டுவிட்டன.'
                : 'All completed field repairs have been audited and certified. New worker submissions will appear here.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {readyToVerify.map((comp) => (
              <div
                key={comp.id}
                className="p-4 rounded-2xl border border-emerald-200 bg-sage-50/60 space-y-3.5"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-forest-800 bg-white px-2 py-0.5 rounded border border-sage-200">
                      {comp.id}
                    </span>
                    <h3 className="font-bold text-sm text-sage-900 mt-1.5">{comp.title}</h3>
                    <p className="text-xs text-sage-500">
                      {comp.location.village}, {comp.location.district}
                    </p>
                  </div>
                  <StatusBadge status={comp.status} language={language} />
                </div>

                {comp.photoAfter && (
                  <BeforeAfterSlider
                    beforeImage={comp.photoBefore}
                    afterImage={comp.photoAfter}
                    beforeLabel="Before"
                    afterLabel="Repaired"
                    height="h-48"
                  />
                )}

                <div className="text-xs text-sage-700 bg-white p-3 rounded-xl border border-sage-200">
                  <strong className="text-sage-900">Worker Notes:</strong>{' '}
                  {comp.repairNotes || 'Completed standard repair protocol.'}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedComplaintForVerification(comp)}
                  className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-limeaccent-400" />
                  <span>Inspect & Approve Verification Stamp</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Analytics Charts + Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rf-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-sage-900">Complaints by Category</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#16A36A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 rf-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-sage-900">Pipeline Split</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusPieData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={68} paddingAngle={3}>
                  {statusPieData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center text-[11px]">
            {statusPieData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1 text-sage-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rf-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-sage-900">Recent Audit & Activity Log</h3>
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {activityHistory.map((item) => (
              <div key={item.id} className="p-2.5 rounded-xl bg-sage-50 border border-sage-200 text-xs flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-forest-800 text-[11px]">{item.id}</span>
                    <StatusBadge status={item.status} language={language} />
                  </div>
                  <p className="font-semibold text-sage-900 truncate mt-1">{item.title}</p>
                  <p className="text-[11px] text-sage-500">
                    {item.assignedWorker ? `Crew: ${item.assignedWorker.name}` : 'Awaiting dispatch'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Priority Triage & Worker Assignment Matrix */}
      <div className="rf-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-sage-100 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-sage-900">
                Grievance Triage & Field Assignment Matrix
              </h2>
              <p className="text-xs text-sage-500">Sorted automatically by AI priority severity</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-sage-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={triageSearch}
                onChange={(e) => setTriageSearch(e.target.value)}
                placeholder="Search ID, village..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center bg-sage-100 p-0.5 rounded-xl border border-sage-200 text-[11px] font-bold">
              {(['all', 'pending', 'active', 'verified'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTriageFilter(tab)}
                  className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                    triageFilter === tab ? 'bg-white text-forest-800 shadow-xs' : 'text-sage-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sage-50 text-sage-600 font-bold uppercase tracking-wider border-b border-sage-200">
              <tr>
                <th className="py-3 px-3">ID</th>
                <th className="py-3 px-3">Issue Title</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Assigned Crew</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage-100">
              {filteredTriage.map((c) => (
                <tr key={c.id} className="hover:bg-sage-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-forest-800">{c.id}</td>
                  <td className="py-3 px-3 font-semibold text-sage-900 max-w-xs truncate">{c.title}</td>
                  <td className="py-3 px-3 text-sage-600">{c.location.village}</td>
                  <td className="py-3 px-3">
                    <SeverityBadge severity={c.severity} language={language} />
                  </td>
                  <td className="py-3 px-3 text-sage-800">
                    {c.assignedWorker ? (
                      <span className="font-semibold text-forest-800 inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {c.assignedWorker.name}
                      </span>
                    ) : (
                      <span className="text-sage-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={c.status} language={language} />
                  </td>
                  <td className="py-3 px-3 text-right">
                    {c.status === 'reported' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedComplaintForAssign(c)}
                        className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                      >
                        Assign Worker
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedComplaintForAssign(c)}
                        className="text-emerald-700 hover:text-forest-800 font-bold px-2 py-1"
                      >
                        Re-assign
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Embedded GIS Map */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-sage-900">
            Panchayat Command GIS Surveillance Map
          </h2>
        </div>
        <InteractiveGisMap
          heightClass="h-[440px]"
          onSelectComplaint={(c) => {
            if (c.status === 'repaired') {
              setSelectedComplaintForVerification(c);
            } else {
              setSelectedComplaintForAssign(c);
            }
          }}
        />
      </div>

      {/* Modal: Assign Worker */}
      {selectedComplaintForAssign && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-md w-full p-6 space-y-4 border border-sage-200 animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                  Dispatch Field Crew
                </span>
                <h3 className="text-base font-bold text-sage-900 mt-0.5">
                  {selectedComplaintForAssign.title}
                </h3>
                <p className="text-xs text-sage-500 font-mono">{selectedComplaintForAssign.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaintForAssign(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-sage-700">
                  Select Certified Maintenance Worker
                </label>
                {workers.map((w) => (
                  <label
                    key={w.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      selectedWorkerId === w.id
                        ? 'bg-sage-50 border-forest-800 ring-1 ring-forest-800 font-bold text-forest-900'
                        : 'bg-white border-sage-200 hover:bg-sage-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="worker"
                        value={w.id}
                        checked={selectedWorkerId === w.id}
                        onChange={(e) => setSelectedWorkerId(e.target.value)}
                        className="accent-emerald-600"
                      />
                      <div>
                        <p className="font-bold text-sage-900">{w.name}</p>
                        <p className="text-[11px] text-sage-500 font-normal">{w.specialization}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-sage-100 text-sage-700 font-semibold">
                        {w.activeTasks} active
                      </span>
                      <p className="text-[11px] text-amber-600 font-bold mt-0.5">★ {w.rating}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedComplaintForAssign(null)}
                  className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-sage-900 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-sm"
                >
                  Confirm Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Verification */}
      {selectedComplaintForVerification && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-sage-200 animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                  Official Certification
                </span>
                <h3 className="text-base font-bold text-sage-900 mt-0.5">
                  {selectedComplaintForVerification.title}
                </h3>
                <p className="text-xs text-sage-500 font-mono">
                  {selectedComplaintForVerification.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaintForVerification(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedComplaintForVerification.photoAfter && (
              <BeforeAfterSlider
                beforeImage={selectedComplaintForVerification.photoBefore}
                afterImage={selectedComplaintForVerification.photoAfter}
                beforeLabel="Reported"
                afterLabel="Repaired"
                height="h-56"
              />
            )}

            <form onSubmit={handleVerifySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-sage-700 mb-1">
                  Panchayat Officer Audit Remarks
                </label>
                <textarea
                  rows={2}
                  value={officerRemarks}
                  onChange={(e) => setOfficerRemarks(e.target.value)}
                  className="w-full p-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                />
              </div>

              <div>
                <label className="block font-bold text-sage-700 mb-1">
                  Quality Satisfaction Rating
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setOfficerRating(star)}
                      className={`text-xl transition-transform ${
                        star <= officerRating ? 'text-amber-500 scale-110' : 'text-sage-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-sage-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedComplaintForVerification(null)}
                  className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-sage-900 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-sm flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Certify & Close Grievance</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
