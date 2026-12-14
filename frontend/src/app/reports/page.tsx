'use client';

import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { FileText, Printer, ShieldCheck, Building2 } from 'lucide-react';

export default function ReportsPage() {
  const { complaints, language } = useApp();

  const total = complaints.length;
  const verified = complaints.filter((c) => c.status === 'verified').length;
  const resolutionRate = total > 0 ? Math.round((verified / total) * 100) : 0;

  const statusChartData = useMemo(() => {
    const counts = {
      Reported: complaints.filter((c) => c.status === 'reported').length,
      Assigned: complaints.filter((c) => c.status === 'assigned').length,
      InProgress: complaints.filter((c) => c.status === 'in_progress').length,
      Repaired: complaints.filter((c) => c.status === 'repaired').length,
      Verified: verified,
    };
    return Object.entries(counts).map(([stage, count]) => ({ stage, count }));
  }, [complaints, verified]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4 print:hidden">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            <span>Panchayat Executive Audit</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'கிராம பஞ்சாயத்து தணிக்கை அறிக்கை'
              : 'Panchayat Governance & Agro Audit Report'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            Official consolidated documentation of infrastructure redressal and agricultural productivity.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm shadow-sm flex items-center gap-2 self-start sm:self-center transition-colors"
        >
          <Printer className="w-4 h-4 text-limeaccent-400" />
          <span>Print / Export Official PDF</span>
        </button>
      </div>

      {/* Printable Report Document */}
      <div className="rf-card p-6 sm:p-10 space-y-8 print:border-none print:shadow-none print:p-0">
        {/* Letterhead */}
        <div className="text-center space-y-2 border-b-2 border-forest-800 pb-6">
          <div className="w-12 h-12 rounded-2xl bg-forest-800 text-limeaccent-400 flex items-center justify-center mx-auto mb-2">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-forest-800">
            Government of Tamil Nadu • Rural Development & Panchayat Raj
          </h2>
          <p className="text-sm font-bold text-sage-700">
            Ammapettai & Pattukkottai Block Gram Panchayat Unified Redressal Cell
          </p>
          <div className="flex flex-wrap justify-center items-center gap-3 text-xs text-sage-500 font-mono pt-1">
            <span>
              Report ID: <strong className="text-sage-900">REP-TN-2026-AUG-99</strong>
            </span>
            <span>•</span>
            <span>
              Generated:{' '}
              <strong className="text-sage-900">
                {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}
              </strong>
            </span>
            <span>•</span>
            <span className="text-emerald-700 font-bold">AUDITED & CERTIFIED</span>
          </div>
        </div>

        {/* Civic Performance Metrics */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-sage-500 border-b border-sage-200 pb-1.5">
            1. Civic Infrastructure Performance Indices
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200">
              <span className="text-sage-500 block">Total Logged Grievances</span>
              <strong className="text-2xl font-extrabold text-sage-900 mt-1 block">
                <AnimatedNumber value={total} />
              </strong>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-emerald-800 block">Verified Closed Work</span>
              <strong className="text-2xl font-extrabold text-emerald-700 mt-1 block">
                <AnimatedNumber value={verified} />
              </strong>
            </div>

            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200">
              <span className="text-sage-600 block">Resolution Efficiency</span>
              <strong className="text-2xl font-extrabold text-forest-800 mt-1 block">
                <AnimatedNumber value={resolutionRate} suffix="%" />
              </strong>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-amber-800 block">Avg. Field SLA</span>
              <strong className="text-2xl font-extrabold text-amber-700 mt-1 block">28.4 Hrs</strong>
            </div>
          </div>
        </div>

        {/* Visual Stage Chart */}
        <div className="space-y-3 print:hidden">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-sage-500 border-b border-sage-200 pb-1.5">
            2. Redressal Stage Distribution
          </h3>
          <div className="h-48 w-full bg-sage-50/60 p-4 rounded-2xl border border-sage-200">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6DE" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#123B2A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Agricultural Intelligence */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-sage-500 border-b border-sage-200 pb-1.5">
            3. Agro MedKnow Precision Farming Intelligence
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200">
              <span className="text-sage-500 block">Registered Farmholds</span>
              <strong className="text-lg font-extrabold text-sage-900 mt-1 block">480+ Cultivators</strong>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-emerald-800 block">Soil Health Coverage</span>
              <strong className="text-lg font-extrabold text-emerald-700 mt-1 block">92.4%</strong>
            </div>
            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200">
              <span className="text-sage-600 block">DBT Subsidy Disbursal</span>
              <strong className="text-lg font-extrabold text-forest-800 mt-1 block">₹ 48.6 Lakhs</strong>
            </div>
            <div className="p-4 rounded-xl bg-sage-50 border border-sage-200">
              <span className="text-sage-500 block">Mandi Linkages</span>
              <strong className="text-lg font-extrabold text-sage-900 mt-1 block">5 APMC Mandis</strong>
            </div>
          </div>
        </div>

        {/* Detailed Grievance Log Table */}
        <div className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-sage-500 border-b border-sage-200 pb-1.5">
            4. Detailed Grievance Log & Verification Matrix
          </h3>

          <div className="overflow-x-auto rounded-xl border border-sage-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-sage-100 text-forest-800 font-bold uppercase tracking-wider border-b border-sage-200">
                <tr>
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Assigned Worker</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {complaints.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-forest-800">{c.id}</td>
                    <td className="py-2.5 px-3 capitalize text-sage-800">
                      {c.category.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-3 text-sage-700">
                      {c.location.village}, {c.location.district}
                    </td>
                    <td className="py-2.5 px-3 text-sage-800">
                      {c.assignedWorker?.name || 'Unassigned'}
                    </td>
                    <td className="py-2.5 px-3 font-bold uppercase text-sage-700">{c.severity}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={c.status} language={language} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signatures & Digital Seal */}
        <div className="pt-8 border-t-2 border-sage-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs items-center">
          <div className="space-y-1">
            <p className="font-bold text-sage-900">Inspected & Audited By:</p>
            <p className="text-sage-700 font-semibold">Thiru. R. Venkatesan, B.E.</p>
            <p className="text-[11px] text-sage-500">
              Block Development Officer (BDO), Rural Development
            </p>
          </div>

          <div className="sm:text-right">
            <div className="inline-flex items-center gap-2.5 px-4 py-3 border-2 border-dashed border-emerald-600 rounded-2xl bg-emerald-50 text-left">
              <ShieldCheck className="w-6 h-6 text-emerald-700 flex-shrink-0" />
              <div>
                <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-widest block">
                  Digital Audit Seal
                </span>
                <span className="text-xs font-extrabold text-forest-800 block">
                  PANCHAYAT VERIFIED 2026
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
