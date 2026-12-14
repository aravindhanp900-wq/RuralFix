'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import {
  PUBLIC_AUTH_ROUTES,
  getDefaultRouteForRole,
  isRoleAuthorizedForPath,
} from '../../services/firebase/rbac';
import { ShieldCheck } from 'lucide-react';

export const RouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { firebaseUser, userProfile, role, loading, isConfigured } = useAuth();

  const isAuthPage = PUBLIC_AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  useEffect(() => {
    if (loading) return;

    // If Firebase config is not present yet, direct users on protected routes to /login setup screen
    if (!isConfigured) {
      if (!isAuthPage) {
        router.replace('/login');
      }
      return;
    }

    // 1. Unauthenticated users cannot access protected routes
    if (!firebaseUser) {
      if (!isAuthPage) {
        const nextUrl = pathname !== '/' ? `?redirect=${encodeURIComponent(pathname)}` : '';
        router.replace(`/login${nextUrl}`);
      }
      return;
    }

    // 2. Unverified email/password users must verify email first
    if (!firebaseUser.emailVerified) {
      if (pathname !== '/verify-email' && pathname !== '/forgot-password') {
        router.replace('/verify-email');
      }
      return;
    }

    // 3. Authenticated & verified user visiting /login, /signup, or /verify-email -> redirect to role dashboard
    if (pathname === '/login' || pathname === '/signup' || pathname === '/verify-email') {
      router.replace(getDefaultRouteForRole(role));
      return;
    }

    // 4. Role-based route authorization
    if (userProfile && !isRoleAuthorizedForPath(role, pathname)) {
      router.replace('/unauthorized');
    }
  }, [loading, isConfigured, firebaseUser, userProfile, role, pathname, isAuthPage, router]);

  if (loading && !isAuthPage) {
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

  // Prevent flashing protected content before redirect completes
  if (!isAuthPage && (!isConfigured || !firebaseUser || !firebaseUser.emailVerified)) {
    return null;
  }

  if (!isAuthPage && userProfile && !isRoleAuthorizedForPath(role, pathname)) {
    return null;
  }

  return <>{children}</>;
};
