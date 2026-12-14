'use client';

import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordStrengthMeterProps {
  password: string;
}

export function evaluatePasswordStrength(password: string) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  let label = 'Too Short';
  let color = 'bg-rose-500';
  let textColor = 'text-rose-700';

  if (score >= 5) {
    label = 'Strong';
    color = 'bg-emerald-600';
    textColor = 'text-emerald-700';
  } else if (score === 4) {
    label = 'Good';
    color = 'bg-emerald-500';
    textColor = 'text-emerald-700';
  } else if (score === 3) {
    label = 'Fair';
    color = 'bg-amber-500';
    textColor = 'text-amber-700';
  } else if (password.length > 0) {
    label = 'Weak';
    color = 'bg-rose-500';
    textColor = 'text-rose-700';
  }

  return { checks, score, label, color, textColor };
}

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({ password }) => {
  if (!password) return null;

  const { checks, score, label, color, textColor } = evaluatePasswordStrength(password);
  const pct = Math.max(15, (score / 5) * 100);

  return (
    <div className="p-3 rounded-xl bg-sage-50 border border-sage-200 space-y-2 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sage-600">Password Strength</span>
        <span className={`font-bold ${textColor}`}>{label}</span>
      </div>

      <div className="w-full h-1.5 bg-sage-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-1 pt-0.5 text-[10px]">
        {[
          { ok: checks.length, text: '8+ characters' },
          { ok: checks.upper, text: 'Uppercase (A-Z)' },
          { ok: checks.number, text: 'Number (0-9)' },
          { ok: checks.special, text: 'Special (!@#$)' },
        ].map((item) => (
          <span
            key={item.text}
            className={`flex items-center gap-1 font-medium ${
              item.ok ? 'text-emerald-700' : 'text-sage-500'
            }`}
          >
            {item.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 text-sage-400" />}
            <span>{item.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
