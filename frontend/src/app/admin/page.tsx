'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  collection,
  getDocs,
  orderBy,
  query,
  limit,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useAuth } from '../../context/AuthContext';
import { getFirebaseDb, getFirebaseFunctions } from '../../services/firebase/client';
import { ALL_ROLES } from '../../services/firebase/rbac';
import { UserProfileDoc, LoginNotificationRecord, UserRole } from '../../types';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  ShieldCheck,
  Users,
  MailCheck,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { firebaseUser, userProfile } = useAuth();
  const [users, setUsers] = useState<UserProfileDoc[]>([]);
  const [notifications, setNotifications] = useState<LoginNotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setFeedback(null);

    try {
      // First try server API (uses Firebase Admin SDK when configured)
      const token = firebaseUser ? await firebaseUser.getIdToken() : '';
      const res = await fetch('/api/auth/admin/assign-role', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.ok) {
        const json = await res.json();
        setUsers(json.users || []);
        setNotifications(json.loginNotifications || []);
        setLoading(false);
        return;
      }

      // Fallback: direct Firestore read under Admin security rules
      const db = getFirebaseDb();
      if (db) {
        const [uSnap, nSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50))),
          getDocs(
            query(collection(db, 'loginNotifications'), orderBy('loginTime', 'desc'), limit(30))
          ),
        ]);
        setUsers(uSnap.docs.map((d) => d.data() as UserProfileDoc));
        setNotifications(
          nSnap.docs.map((d) => ({ id: d.id, ...(d.data() as LoginNotificationRecord) }))
        );
      }
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Unable to load admin governance records.',
      });
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignRole = async (targetUid: string, nextRole: UserRole) => {
    setUpdatingUid(targetUid);
    setFeedback(null);

    try {
      const token = firebaseUser ? await firebaseUser.getIdToken() : '';
      const apiRes = await fetch('/api/auth/admin/assign-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ targetUid, role: nextRole }),
      });

      if (apiRes.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.uid === targetUid ? { ...u, role: nextRole } : u))
        );
        setFeedback({ type: 'ok', text: `Role updated to ${nextRole.toUpperCase()} via Admin API.` });
        setUpdatingUid(null);
        return;
      }

      // Fallback to 2nd Gen callable Cloud Function assignUserRole
      const functions = getFirebaseFunctions();
      if (!functions) throw new Error('Firebase Admin API or Cloud Functions not configured.');
      const assignFn = httpsCallable(functions, 'assignUserRole');
      await assignFn({ targetUid, role: nextRole });
      setUsers((prev) => prev.map((u) => (u.uid === targetUid ? { ...u, role: nextRole } : u)));
      setFeedback({
        type: 'ok',
        text: `Role updated to ${nextRole.toUpperCase()} via Cloud Function.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to update role.' });
    } finally {
      setUpdatingUid(null);
    }
  };

  const securityAlertCount = notifications.filter(
    (n) => n.isNewDevice || n.isNewLocation
  ).length;
  const sentEmailCount = notifications.filter((n) => n.emailStatus === 'sent').length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800 text-limeaccent-400 text-xs font-bold mb-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>System Admin Governance</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            Admin RBAC & Security Audit Console
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            Provision trusted Worker, Authority, and Admin roles and audit login email notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="bg-white border border-sage-200 hover:bg-sage-50 text-forest-800 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 self-start sm:self-center shadow-xs"
        >
          <RefreshCw className={`w-4 h-4 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Records</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">Registered Accounts</span>
            <h3 className="text-2xl font-extrabold text-forest-800 mt-1">
              <AnimatedNumber value={users.length} />
            </h3>
            <p className="text-[11px] text-sage-500 mt-1">Admin: {userProfile?.email}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sage-100 text-forest-800 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">Login Emails Dispatched</span>
            <h3 className="text-2xl font-extrabold text-emerald-700 mt-1">
              <AnimatedNumber value={sentEmailCount} />
            </h3>
            <p className="text-[11px] text-emerald-700 mt-1">Resend verified deliveries</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
            <MailCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="rf-card p-5 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-sage-500">New Device / Location Alerts</span>
            <h3 className="text-2xl font-extrabold text-amber-700 mt-1">
              <AnimatedNumber value={securityAlertCount} />
            </h3>
            <p className="text-[11px] text-sage-500 mt-1">Flagged security events</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* User Role Provisioning Table */}
      <div className="rf-card p-6 space-y-4">
        <h2 className="text-base font-bold text-sage-900">
          User Role Provisioning (Trusted Admin Process)
        </h2>

        {users.length === 0 ? (
          <EmptyState
            title="No Firestore user records loaded yet"
            description="Sign up accounts or ensure FIREBASE_SERVICE_ACCOUNT_KEY is configured for server Admin queries."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sage-50 text-sage-600 font-bold uppercase tracking-wider border-b border-sage-200">
                <tr>
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Verified</th>
                  <th className="py-3 px-3">Current Role</th>
                  <th className="py-3 px-3 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-sage-50/70">
                    <td className="py-3 px-3 font-bold text-sage-900">{u.fullName}</td>
                    <td className="py-3 px-3 text-sage-600 font-mono">{u.email}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.emailVerified
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {u.emailVerified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="uppercase font-bold text-[11px] px-2.5 py-0.5 rounded-md bg-sage-100 text-forest-800 border border-sage-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <select
                        aria-label={`Assign role for ${u.email}`}
                        value={u.role}
                        disabled={updatingUid === u.uid}
                        onChange={(e) => handleAssignRole(u.uid, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 rounded-lg border border-sage-200 bg-white text-xs font-bold text-forest-800 focus:outline-none"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Login Security Audit Log */}
      <div className="rf-card p-6 space-y-4">
        <h2 className="text-base font-bold text-sage-900">
          Recent Login Notification Audit Log
        </h2>

        {notifications.length === 0 ? (
          <EmptyState
            title="No login notifications recorded yet"
            description="Every successful email/password and Google login invokes the 2nd Gen Cloud Function and logs delivery status here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sage-50 text-sage-600 font-bold uppercase tracking-wider border-b border-sage-200">
                <tr>
                  <th className="py-3 px-3">UID</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Time</th>
                  <th className="py-3 px-3">Flags</th>
                  <th className="py-3 px-3">Email Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {notifications.map((n, i) => (
                  <tr key={n.id || i} className="hover:bg-sage-50/70">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-sage-700">
                      {n.uid.slice(0, 10)}...
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-sage-900">{n.loginMethod}</td>
                    <td className="py-2.5 px-3 text-sage-600">
                      {new Date(n.loginTime).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 space-x-1">
                      {n.isNewDevice && (
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                          New Device
                        </span>
                      )}
                      {n.isNewLocation && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          New Location
                        </span>
                      )}
                      {!n.isNewDevice && !n.isNewLocation && (
                        <span className="px-2 py-0.5 rounded bg-sage-100 text-sage-700 text-[10px] font-semibold">
                          Trusted
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          n.emailStatus === 'sent'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : n.emailStatus === 'rate_limited'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {n.emailStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
