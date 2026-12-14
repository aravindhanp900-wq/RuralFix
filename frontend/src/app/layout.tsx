'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import '../styles/globals.css';
import { AuthProvider } from '../context/AuthContext';
import { AppProvider, useApp } from '../context/AppContext';
import { RouteGuard } from '../components/auth/RouteGuard';
import { PUBLIC_AUTH_ROUTES } from '../services/firebase/rbac';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { ComplaintModal } from '../components/ComplaintModal';
import { ToastNotification } from '../components/ui/ToastNotification';
import { FloatingAgroBot } from '../components/FloatingAgroBot';

function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isReportModalOpen, openReportModal, closeReportModal } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthShellRoute = PUBLIC_AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isAuthShellRoute) {
    return (
      <RouteGuard>
        {children}
        <ToastNotification />
      </RouteGuard>
    );
  }

  return (
    <RouteGuard>
      <div className="min-h-screen flex bg-sage-50 text-sage-900">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Navbar
            onOpenReportModal={openReportModal}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          />

          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto rf-page-enter">
            {children}
          </main>
        </div>

        <ToastNotification />
        <FloatingAgroBot />

        <ComplaintModal isOpen={isReportModalOpen} onClose={closeReportModal} />
      </div>
    </RouteGuard>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <title>RuralFix – Agro MedKnow Nexus</title>
        <meta
          name="description"
          content="Unified Rural Infrastructure Grievance Redressal & AI-Powered Smart Agriculture Decision Support Platform"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F7F9F5] text-[#17231D] antialiased selection:bg-emerald-600 selection:text-white">
        <AuthProvider>
          <AppProvider>
            <AppLayoutContent>{children}</AppLayoutContent>
          </AppProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
