'use client';

import React from 'react';

interface SkeletonCardProps {
  lines?: number;
  hasMedia?: boolean;
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  lines = 3,
  hasMedia = false,
  className = '',
}) => {
  return (
    <div className={`bg-white rounded-2xl border border-sage-200 p-5 space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl rf-skeleton" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-32 rounded-md rf-skeleton" />
            <div className="h-2.5 w-20 rounded-md rf-skeleton" />
          </div>
        </div>
        <div className="h-6 w-16 rounded-full rf-skeleton" />
      </div>
      {hasMedia && <div className="h-44 w-full rounded-xl rf-skeleton" />}
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-3 rounded-md rf-skeleton"
            style={{ width: idx === lines - 1 ? '68%' : '100%' }}
          />
        ))}
      </div>
    </div>
  );
};
