'use client';

import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, X } from 'lucide-react';

export const ToastNotification: React.FC = () => {
  const { activeNotification, dismissNotification } = useApp();

  useEffect(() => {
    if (!activeNotification) return;
    const timer = setTimeout(() => {
      dismissNotification();
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeNotification, dismissNotification]);

  if (!activeNotification) return null;

  return (
    <div className="fixed top-20 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] animate-fade-up pointer-events-auto print-hide">
      <div className="bg-forest-800 text-white rounded-2xl p-3.5 shadow-elevated border border-forest-600 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-emerald-600/30 border border-limeaccent-400/40 flex items-center justify-center flex-shrink-0 text-limeaccent-400">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-limeaccent-400">
            System Update
          </p>
          <p className="text-xs font-medium text-white/95 leading-snug mt-0.5">
            {activeNotification}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissNotification}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
