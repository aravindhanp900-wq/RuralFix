'use client';

import React from 'react';
import { ComplaintStatus, IssueSeverity, Language } from '../../types';
import { CheckCircle2, Clock, Wrench, AlertTriangle, ShieldCheck, CircleDot, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: ComplaintStatus;
  language?: Language;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, language = 'en', size = 'sm' }) => {
  const configs: Record<ComplaintStatus, {
    labelEn: string;
    labelTa: string;
    classes: string;
    icon: React.ReactNode;
  }> = {
    reported: {
      labelEn: 'Reported',
      labelTa: 'பதிவானது',
      classes: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: <CircleDot className="w-3 h-3 text-sky-600" />,
    },
    assigned: {
      labelEn: 'Assigned',
      labelTa: 'நியமனம்',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Clock className="w-3 h-3 text-amber-600" />,
    },
    in_progress: {
      labelEn: 'Repairing',
      labelTa: 'பணி நடக்கிறது',
      classes: 'bg-orange-50 text-orange-800 border-orange-200',
      icon: <Wrench className="w-3 h-3 text-orange-600" />,
    },
    repaired: {
      labelEn: 'Repaired',
      labelTa: 'சரிசெய்யப்பட்டது',
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="w-3 h-3 text-emerald-600" />,
    },
    verified: {
      labelEn: 'Verified',
      labelTa: 'சரிபார்க்கப்பட்டது',
      classes: 'bg-forest-800 text-limeaccent-200 border-forest-700',
      icon: <ShieldCheck className="w-3 h-3 text-limeaccent-400" />,
    },
    rejected: {
      labelEn: 'Rejected',
      labelTa: 'நிராகரிக்கப்பட்டது',
      classes: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <XCircle className="w-3 h-3 text-rose-600" />,
    },
  };

  const cfg = configs[status] || configs.reported;
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${padding} ${cfg.classes}`}>
      {cfg.icon}
      <span>{language === 'ta' ? cfg.labelTa : cfg.labelEn}</span>
    </span>
  );
};

interface SeverityBadgeProps {
  severity: IssueSeverity;
  language?: Language;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, language = 'en' }) => {
  const configs: Record<IssueSeverity, { labelEn: string; labelTa: string; classes: string }> = {
    critical: {
      labelEn: 'Critical',
      labelTa: 'மிக அவசரம்',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    high: {
      labelEn: 'High',
      labelTa: 'அதிகம்',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    medium: {
      labelEn: 'Normal',
      labelTa: 'நடுத்தரம்',
      classes: 'bg-sage-100 text-forest-800 border-sage-200',
    },
    low: {
      labelEn: 'Low',
      labelTa: 'குறைவு',
      classes: 'bg-slate-100 text-slate-700 border-slate-200',
    },
  };

  const cfg = configs[severity] || configs.medium;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide ${cfg.classes}`}>
      {severity === 'critical' && <AlertTriangle className="w-2.5 h-2.5" />}
      <span>{language === 'ta' ? cfg.labelTa : cfg.labelEn}</span>
    </span>
  );
};
