'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../services/firebase/rbac';
import { AuthShell } from '../../components/auth/AuthShell';
import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react';

export default function UnauthorizedPage() {
  const router = useRouter();
  const { role, userProfile, logout } = useAuth();

  const homeRoute = getDefaultRouteForRole(role);

  return (
    <AuthShell
      title="Access Restricted"
      subtitle="Your authenticated role does not have permission to view that module."
    >
      <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 text-xs">
        <div className="flex items-center gap-2.5 text-rose-800 font-bold text-sm">
          <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>403 • Insufficient Role Privileges</span>
        </div>
        <p className="text-rose-900 leading-relaxed">
          Signed in as <strong>{userProfile?.email || 'Authenticated User'}</strong> with role{' '}
          <span className="uppercase font-extrabold bg-white px-2 py-0.5 rounded border border-rose-200">
            {role}
          </span>
          . Protected Worker, Authority, and Admin modules require administrator provisioning.
        </p>
      </div>

      <div className="space-y-3">
        <Link
          href={homeRoute}
          className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <span>Return to My Dashboard</span>
          <ArrowRight className="w-4 h-4 text-limeaccent-400" />
        </Link>

        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace('/login');
          }}
          className="w-full bg-sage-100 hover:bg-sage-200 text-forest-800 font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </AuthShell>
  );
}
