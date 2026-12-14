'use client';

import React, { useState, useRef, useCallback } from 'react';
import { MoveHorizontal, CheckCircle2, AlertTriangle } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  height?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Before Repair',
  afterLabel = 'After Repair',
  height = 'h-64 sm:h-80',
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(4, Math.min(96, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleTouchMove = (e: React.TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    handleMove(e.clientX);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${height} overflow-hidden rounded-2xl select-none border border-sage-200 shadow-card cursor-ew-resize bg-forest-950`}
      onMouseDown={(e) => {
        setIsDragging(true);
        handleMove(e.clientX);
      }}
      onMouseUp={() => setIsDragging(false)}
      onMouseLeave={() => setIsDragging(false)}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchStart={(e) => handleMove(e.touches[0].clientX)}
    >
      {/* After Image (Full background) */}
      <img
        src={afterImage}
        alt={afterLabel}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute top-3 right-3 bg-forest-800/90 text-limeaccent-300 text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm pointer-events-none backdrop-blur-xs border border-forest-600 flex items-center gap-1">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{afterLabel}</span>
      </div>

      {/* Before Image (Clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${sliderPosition}%` }}
      >
        <img
          src={beforeImage}
          alt={beforeLabel}
          className="absolute inset-0 h-full object-cover max-w-none pointer-events-none"
          style={{ width: containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%' }}
        />
        <div className="absolute top-3 left-3 bg-rose-900/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm pointer-events-none backdrop-blur-xs border border-rose-700/60 flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
          <span>{beforeLabel}</span>
        </div>
      </div>

      {/* Divider Line & Handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white/95 shadow-lg flex items-center justify-center pointer-events-none"
        style={{ left: `${sliderPosition}%` }}
      >
        <div className="w-9 h-9 -ml-[1px] bg-white text-forest-800 rounded-full shadow-elevated border-2 border-emerald-600 flex items-center justify-center">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
};
