'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../services/firebase/rbac';
import { AuthShell } from '../../components/auth/AuthShell';
import { ShieldAlert, ArrowRight } from 'lucide-react';

export default function UnauthorizedPage() {
  const { role, userProfile, firebaseUser } = useAuth();

  const homeRoute = firebaseUser ? getDefaultRouteForRole(role) : '/';

  return (
    <AuthShell
      title="Access Restricted"
      subtitle="This module is reserved for authenticated users with the appropriate role."
      showConfigurationWarning={false}
    >
      <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 text-xs">
        <div className="flex items-center gap-2.5 text-rose-800 font-bold text-sm">
          <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>403 • Insufficient Role Privileges</span>
        </div>
        <p className="text-rose-900 leading-relaxed">
          {firebaseUser ? (
            <>
              Signed in as <strong>{userProfile?.email || 'Authenticated User'}</strong> with role{' '}
              <span className="uppercase font-extrabold bg-white px-2 py-0.5 rounded border border-rose-200">
                {role}
              </span>
              . Protected Worker, Authority, and Admin modules require administrator provisioning.
            </>
          ) : (
            'Sign in with an authorized account to access Worker, Authority, or Admin modules. The public RuralFix dashboard remains available.'
          )}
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
      </div>
    </AuthShell>
  );
}
