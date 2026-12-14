'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';
import { InteractiveGisMap } from '../../components/InteractiveGisMap';
import { Complaint } from '../../types';
import { StatusBadge, SeverityBadge } from '../../components/ui/StatusBadge';
import { Globe, ChevronRight, X } from 'lucide-react';

export default function MapPage() {
  const { complaints, language } = useApp();
  const [inspectedComplaint, setInspectedComplaint] = useState<Complaint | null>(null);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            <span>{language === 'ta' ? 'தேசிய செயற்கைக்கோள் வரைபடம்' : 'National Satellite GIS Matrix'}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta' ? 'இந்திய கிராம ஸ்மார்ட் வரைபடம்' : 'Village Smart GIS Map'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'கிராம உள்கட்டமைப்பு புகார்கள், மண்டி சந்தைகள் மற்றும் வானிலை அபாயங்களை நேரடியாக ஆராயுங்கள்.'
              : 'Explore live geo-tagged civic complaints, APMC mandi hubs, weather risks, and agricultural schemes.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-forest-800 bg-white px-4 py-2.5 rounded-xl border border-sage-200 shadow-xs self-start sm:self-center">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
          <span className="font-bold">{complaints.length} Live Civic Pins</span>
        </div>
      </div>

      {/* Map */}
      <InteractiveGisMap
        heightClass="h-[620px]"
        onSelectComplaint={(c) => setInspectedComplaint(c)}
      />

      {/* Selected Complaint Inspector */}
      {inspectedComplaint && (
        <div className="rf-card p-6 space-y-4 animate-fade-up">
          <div className="flex justify-between items-start gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-forest-800 bg-sage-100 px-2.5 py-0.5 rounded-md border border-sage-200">
                  {inspectedComplaint.id}
                </span>
                <SeverityBadge severity={inspectedComplaint.severity} language={language} />
                <StatusBadge status={inspectedComplaint.status} language={language} />
              </div>
              <h3 className="font-extrabold text-lg text-sage-900 mt-2">
                {inspectedComplaint.title}
              </h3>
              <p className="text-xs text-sage-500 mt-0.5">
                {inspectedComplaint.location.address}, {inspectedComplaint.location.village},{' '}
                {inspectedComplaint.location.district} ({inspectedComplaint.location.state})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInspectedComplaint(null)}
              className="p-1.5 rounded-lg bg-sage-100 hover:bg-sage-200 text-sage-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 bg-sage-50 rounded-xl border border-sage-200">
              <span className="text-sage-500 block mb-0.5">Status</span>
              <strong className="text-forest-800 capitalize text-sm">
                {inspectedComplaint.status.replace('_', ' ')}
              </strong>
            </div>
            <div className="p-3.5 bg-sage-50 rounded-xl border border-sage-200">
              <span className="text-sage-500 block mb-0.5">AI Priority</span>
              <strong className="text-rose-700 uppercase text-sm">
                {inspectedComplaint.severity}
              </strong>
            </div>
            <div className="p-3.5 bg-sage-50 rounded-xl border border-sage-200">
              <span className="text-sage-500 block mb-0.5">Assigned Crew</span>
              <strong className="text-sage-900 text-sm">
                {inspectedComplaint.assignedWorker?.name || 'Pending Dispatch'}
              </strong>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-sage-100">
            <Link
              href="/ruralfix"
              className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
            >
              <span>Open Public Tracker</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
