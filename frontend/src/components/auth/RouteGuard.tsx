'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { PUBLIC_AUTH_ROUTES, isAuthenticationRequiredPath, isRoleAuthorizedForPath } from '../../services/firebase/rbac';
import { ShieldCheck } from 'lucide-react';

export const RouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { firebaseUser, userProfile, role, loading, isConfigured } = useAuth();

  const requiresAuthentication = isAuthenticationRequiredPath(pathname);
  const isAuthPage = PUBLIC_AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  useEffect(() => {
    if (!requiresAuthentication) {
      return;
    }
    if (loading) return;

    if (!isConfigured || !firebaseUser) {
      router.replace('/unauthorized');
      return;
    }

    if (!firebaseUser.emailVerified) {
      router.replace('/verify-email');
      return;
    }

    if (!userProfile || !isRoleAuthorizedForPath(role, pathname)) {
      router.replace('/unauthorized');
    }
  }, [loading, isConfigured, firebaseUser, userProfile, role, pathname, requiresAuthentication, router]);

  if (requiresAuthentication && loading && !isAuthPage) {
    return (
      <div className="min-h-screen bg-sage-50 flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-forest-800 text-limeaccent-400 flex items-center justify-center shadow-sm animate-pulse">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-bold text-forest-800">Verifying RuralFix Security Session...</p>
          <p className="text-xs text-sage-500">Checking Firebase authentication & role permissions</p>
        </div>
      </div>
    );
  }

  if (
    requiresAuthentication &&
    !isAuthPage &&
    (!isConfigured || !firebaseUser || !firebaseUser.emailVerified || !userProfile)
  ) {
    return null;
  }

  if (
    requiresAuthentication &&
    !isAuthPage &&
    userProfile &&
    !isRoleAuthorizedForPath(role, pathname)
  ) {
    return null;
  }

  return <>{children}</>;
};
