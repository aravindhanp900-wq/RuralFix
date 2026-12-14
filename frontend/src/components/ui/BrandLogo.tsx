'use client';

import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, darkSurface = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative w-10 h-10 rounded-xl bg-forest-800 flex items-center justify-center shadow-sm border border-forest-700 flex-shrink-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/25 via-transparent to-limeaccent-400/15" />
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10"
        >
          <path
            d="M12 3C7.5 3 4 6.5 4 11C4 15.5 7.5 19.5 12 21C16.5 19.5 20 15.5 20 11C20 6.5 16.5 3 12 3Z"
            stroke="#B8E986"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 7V17M12 12L15.5 9.5M12 14.5L8.5 11.5"
            stroke="#FFFFFF"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="7" r="1.25" fill="#B8E986" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={`text-base font-extrabold tracking-tight ${darkSurface ? 'text-white' : 'text-forest-800'}`}>
              RuralFix
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-limeaccent-400/30 border border-limeaccent-400/50 text-[10px] font-bold text-forest-800 leading-none">
              NEXUS
            </span>
          </div>
          <p className={`text-[11px] font-medium truncate ${darkSurface ? 'text-sage-200' : 'text-sage-500'}`}>
            Agro MedKnow Platform
          </p>
        </div>
      )}
    </div>
  );
};
