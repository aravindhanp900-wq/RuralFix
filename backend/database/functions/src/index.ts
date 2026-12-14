import crypto from 'crypto';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { Resend } from 'resend';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const resendApiKey = defineSecret('RESEND_API_KEY');

const ALLOWED_ROLES = ['citizen', 'farmer', 'worker', 'authority', 'admin'] as const;
type UserRole = (typeof ALLOWED_ROLES)[number];

interface NotifyLoginPayload {
  deviceId?: string;
  deviceName?: string;
  browser?: string;
  loginMethod?: string;
  idempotencyKey?: string;
  appUrl?: string;
}

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function sanitizeText(value: unknown, fallback: string, maxLen = 120): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[<>]/g, '').trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function extractClientIp(rawReq: any): string {
  const forwarded = rawReq?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).split(',')[0].trim();
  }
  return String(rawReq?.ip || rawReq?.socket?.remoteAddress || 'unknown');
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip || ip === 'unknown') return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('::ffff:127.')) return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('172.16.')) return true;
  return false;
}

async function resolveApproximateLocation(rawReq: any, ip: string): Promise<string> {
  // 1. Check standard Cloud Run / App Engine / Cloudflare geo headers
  const city = rawReq?.headers?.['x-appengine-city'] || rawReq?.headers?.['cf-ipcity'];
  const region = rawReq?.headers?.['x-appengine-region'] || rawReq?.headers?.['cf-region'];
  const country = rawReq?.headers?.['x-appengine-country'] || rawReq?.headers?.['cf-ipcountry'];

  const headerParts = [city, region, country]
    .filter((v) => typeof v === 'string' && v.trim() && v !== 'XX')
    .map((v) => String(v).trim());

  if (headerParts.length > 0) {
    return headerParts.join(', ');
  }

  // 2. Fallback IP lookup for public IPs with tight timeout
  if (!isPrivateOrLocalIp(ip)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const geo: any = await res.json();
        const parts = [geo?.city, geo?.region, geo?.country_name].filter(Boolean);
        if (parts.length > 0) {
          return parts.join(', ');
        }
      }
    } catch {
      // Do not fail login notification if geo lookup times out
    }
  }

  return 'Approximate location unavailable';
}

function buildLoginEmailHtml(params: {
  fullName: string;
  email: string;
  loginMethod: string;
  loginTimeDisplay: string;
  browser: string;
  deviceName: string;
  approximateLocation: string;
  isNewDevice: boolean;
  isNewLocation: boolean;
  resetUrl: string;
}): string {
  const {
    fullName,
    email,
    loginMethod,
    loginTimeDisplay,
    browser,
    deviceName,
    approximateLocation,
    isNewDevice,
    isNewLocation,
    resetUrl,
  } = params;

  const isSecurityAlert = isNewDevice || isNewLocation;
  const alertTitle = isNewDevice
    ? 'Security Alert: New Browser / Device Detected'
    : isNewLocation
    ? 'Security Alert: New IP / Location Detected'
    : 'Login Confirmation';

  const alertBanner = isSecurityAlert
    ? `
      <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;padding:14px 16px;margin:18px 0;">
        <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#991B1B;">
          ⚠️ ${alertTitle}
        </p>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#7F1D1D;">
          ${
            isNewDevice && isNewLocation
              ? 'We noticed a sign-in from an unrecognized device and a new location.'
              : isNewDevice
              ? 'This sign-in occurred from a browser or device not previously seen on your account.'
              : 'This sign-in came from a different IP network or approximate location than your previous sessions.'
          }
          If this was not you, reset your password immediately.
        </p>
      </div>
    `
    : `
      <div style="background:#EEF5F0;border:1px solid #C5DBC9;border-radius:12px;padding:12px 16px;margin:18px 0;">
        <p style="margin:0;font-size:13px;color:#123B2A;">
          ✓ Sign-in matched a previously recognized device on your RuralFix account.
        </p>
      </div>
    `;

  return `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F7F9F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#17231D;">
  <div style="max-width:580px;margin:28px auto;background:#FFFFFF;border:1px solid #DCE6DE;border-radius:16px;overflow:hidden;">
    <div style="background:#123B2A;padding:24px 28px;color:#FFFFFF;">
      <p style="margin:0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#B8E986;font-weight:700;">
        RuralFix – Agro MedKnow Nexus
      </p>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;color:#FFFFFF;">
        ${alertTitle}
      </h1>
    </div>

    <div style="padding:24px 28px;">
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">
        Hello <strong>${fullName}</strong>,
      </p>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#394D3E;">
        A successful sign-in to your RuralFix account (<strong>${email}</strong>) was recorded.
      </p>

      ${alertBanner}

      <table style="width:100%;border-collapse:collapse;background:#F7F9F5;border:1px solid #E6EEE7;border-radius:12px;overflow:hidden;font-size:13px;">
        <tr>
          <td style="padding:10px 14px;color:#65826B;border-bottom:1px solid #E6EEE7;">Login Method</td>
          <td style="padding:10px 14px;font-weight:600;color:#17231D;border-bottom:1px solid #E6EEE7;">${loginMethod}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;color:#65826B;border-bottom:1px solid #E6EEE7;">Date & Time</td>
          <td style="padding:10px 14px;font-weight:600;color:#17231D;border-bottom:1px solid #E6EEE7;">${loginTimeDisplay}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;color:#65826B;border-bottom:1px solid #E6EEE7;">Browser</td>
          <td style="padding:10px 14px;font-weight:600;color:#17231D;border-bottom:1px solid #E6EEE7;">${browser}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;color:#65826B;border-bottom:1px solid #E6EEE7;">Device</td>
          <td style="padding:10px 14px;font-weight:600;color:#17231D;border-bottom:1px solid #E6EEE7;">${deviceName}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;color:#65826B;">Approx. Location</td>
          <td style="padding:10px 14px;font-weight:600;color:#17231D;">${approximateLocation}</td>
        </tr>
      </table>

      <div style="margin-top:20px;padding-top:16px;border-top:1px solid #E6EEE7;">
        <p style="margin:0 0 12px;font-size:13px;color:#394D3E;line-height:1.5;">
          If you did not authorize this sign-in, please reset your password immediately and review your active sessions.
        </p>
        <a href="${resetUrl}" style="display:inline-block;background:#123B2A;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:10px;">
          Reset Password & Secure Account
        </a>
      </div>
    </div>

    <div style="background:#F7F9F5;padding:14px 28px;border-top:1px solid #E6EEE7;font-size:11px;color:#65826B;">
      Automated security notification from RuralFix – Agro MedKnow Nexus. Do not share your verification links or credentials.
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Cloud Function (2nd Gen): notifyLoginSecurity
 * - Verifies Firebase Auth context (UID + email fetched exclusively from Admin SDK)
 * - Hashes deviceId & IP server-side
 * - Detects first-time device & changed IP/location
 * - Enforces idempotency & per-user rate limiting
 * - Sends Resend security notification email without blocking login on email failure
 */
export const notifyLoginSecurity = onCall(
  {
    region: 'asia-south1',
    secrets: [resendApiKey],
    timeoutSeconds: 30,
    memory: '256MiB',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication context is required.');
    }

    const uid = request.auth.uid;
    const payload = (request.data || {}) as NotifyLoginPayload;

    // Authoritative user lookup from Firebase Admin Auth (never trust client email input)
    const userRecord = await admin.auth().getUser(uid);
    const recipientEmail = userRecord.email;
    if (!recipientEmail) {
      return {
        ok: true,
        emailStatus: 'skipped',
        reason: 'User account has no email address.',
        isNewDevice: false,
        isNewLocation: false,
      };
    }

    const userDocRef = db.collection('users').doc(uid);
    const userSnap = await userDocRef.get();
    const userDocData = userSnap.exists ? userSnap.data() : undefined;
    const fullName = sanitizeText(
      userDocData?.fullName || userRecord.displayName || recipientEmail.split('@')[0],
      'RuralFix User',
      80
    );

    const loginMethod = sanitizeText(payload.loginMethod, 'Firebase Authentication', 60);
    const browser = sanitizeText(payload.browser, 'Unknown Browser', 80);
    const deviceName = sanitizeText(payload.deviceName, 'Unknown Device', 80);
    const rawDeviceId = sanitizeText(payload.deviceId, `ephemeral-${uid}`, 128);
    const deviceHash = sha256(`${uid}:${rawDeviceId}`);

    const clientIp = extractClientIp(request.rawRequest);
    const ipHash = sha256(`${uid}:${clientIp}`);
    const approximateLocation = await resolveApproximateLocation(request.rawRequest, clientIp);
    const nowIso = new Date().toISOString();

    // Idempotency check
    const idempotencyKey = sanitizeText(
      payload.idempotencyKey,
      `${uid}:${deviceHash}:${nowIso.slice(0, 16)}`,
      160
    );
    const existingIdempotent = await db
      .collection('loginNotifications')
      .where('uid', '==', uid)
      .where('idempotencyKey', '==', idempotencyKey)
      .limit(1)
      .get();

    if (!existingIdempotent.empty) {
      const existingData = existingIdempotent.docs[0].data();
      return {
        ok: true,
        deduplicated: true,
        emailStatus: existingData.emailStatus || 'sent',
        isNewDevice: Boolean(existingData.isNewDevice),
        isNewLocation: Boolean(existingData.isNewLocation),
      };
    }

    // Rate limiting: max 5 login notification emails per user within 10 minutes
    const tenMinutesAgoIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const recentLoginsSnap = await db
      .collection('loginNotifications')
      .where('uid', '==', uid)
      .where('loginTime', '>=', tenMinutesAgoIso)
      .get();

    const isRateLimited = recentLoginsSnap.size >= 5;

    // Compare against knownDevices
    const devicesCol = userDocRef.collection('knownDevices');
    const deviceRef = devicesCol.doc(deviceHash);
    const [deviceSnap, allDevicesSnap] = await Promise.all([
      deviceRef.get(),
      devicesCol.orderBy('lastSeenAt', 'desc').limit(10).get(),
    ]);

    const isNewDevice = !deviceSnap.exists;

    let isNewLocation = false;
    if (!allDevicesSnap.empty) {
      const previousIpHashes = new Set<string>();
      const previousLocations = new Set<string>();
      allDevicesSnap.docs.forEach((doc) => {
        const data = doc.data();
        if (data.lastIpHash) previousIpHashes.add(String(data.lastIpHash));
        if (data.approximateLocation && data.approximateLocation !== 'Approximate location unavailable') {
          previousLocations.add(String(data.approximateLocation));
        }
      });

      const ipChanged = previousIpHashes.size > 0 && !previousIpHashes.has(ipHash);
      const locationChanged =
        approximateLocation !== 'Approximate location unavailable' &&
        previousLocations.size > 0 &&
        !previousLocations.has(approximateLocation);

      isNewLocation = ipChanged || locationChanged;
    }

    // Persist trusted device metadata (server-only)
    await deviceRef.set(
      {
        deviceHash,
        deviceName,
        browser,
        firstSeenAt: deviceSnap.exists ? deviceSnap.data()?.firstSeenAt || nowIso : nowIso,
        lastSeenAt: nowIso,
        approximateLocation,
        lastIpHash: ipHash,
      },
      { merge: true }
    );

    // Update user lastLoginAt (preserving privileged role)
    await userDocRef.set(
      {
        uid,
        email: recipientEmail,
        emailVerified: Boolean(userRecord.emailVerified),
        lastLoginAt: nowIso,
      },
      { merge: true }
    );

    let emailStatus: 'sent' | 'failed' | 'rate_limited' = 'failed';
    let resendEmailId: string | null = null;
    let errorMessage: string | null = null;

    if (isRateLimited) {
      emailStatus = 'rate_limited';
      errorMessage = 'Rate limit exceeded (max 5 notifications per 10 minutes).';
    } else {
      try {
        const apiKey = resendApiKey.value();
        if (!apiKey) {
          throw new Error('RESEND_API_KEY secret is not configured.');
        }

        const resend = new Resend(apiKey);
        const fromAddress =
          process.env.RESEND_FROM_EMAIL || 'RuralFix Security <onboarding@resend.dev>';

        const subject = isNewDevice
          ? 'RuralFix – Security Alert: New Device Detected'
          : isNewLocation
          ? 'RuralFix – Security Alert: New Location Detected'
          : 'RuralFix – New Login Detected';

        const appOrigin =
          typeof payload.appUrl === 'string' && payload.appUrl.startsWith('https://')
            ? payload.appUrl.replace(/\/$/, '')
            : 'https://ruralfix-nexus.web.app';

        const loginTimeDisplay = new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'short',
        }) + ' IST';

        const html = buildLoginEmailHtml({
          fullName,
          email: recipientEmail,
          loginMethod,
          loginTimeDisplay,
          browser,
          deviceName,
          approximateLocation,
          isNewDevice,
          isNewLocation,
          resetUrl: `${appOrigin}/forgot-password`,
        });

        const text = [
          `RuralFix – Agro MedKnow Nexus Security Notification`,
          `Hello ${fullName},`,
          `A login was detected on ${recipientEmail}.`,
          `Method: ${loginMethod}`,
          `Time: ${loginTimeDisplay}`,
          `Browser: ${browser}`,
          `Device: ${deviceName}`,
          `Approx. Location: ${approximateLocation}`,
          isNewDevice ? 'SECURITY ALERT: New browser or device detected.' : '',
          isNewLocation ? 'SECURITY ALERT: New IP address or location detected.' : '',
          `If this wasn't you, reset your password immediately at ${appOrigin}/forgot-password`,
        ]
          .filter(Boolean)
          .join('\n');

        const { data, error } = await resend.emails.send({
          from: fromAddress,
          to: [recipientEmail],
          subject,
          html,
          text,
        });

        if (error) {
          throw new Error(error.message || 'Resend API returned an error.');
        }
        if (!data?.id) {
          throw new Error('Resend did not return an email message ID.');
        }

        emailStatus = 'sent';
        resendEmailId = data.id;
      } catch (err: any) {
        emailStatus = 'failed';
        errorMessage = sanitizeText(err?.message, 'Failed to dispatch login email.', 250);
        console.error('Resend login notification failed:', errorMessage);
      }
    }

    // Store login notification audit record
    const notificationRef = db.collection('loginNotifications').doc();
    await notificationRef.set({
      uid,
      loginMethod,
      deviceHash,
      loginTime: nowIso,
      isNewDevice,
      isNewLocation,
      emailStatus,
      idempotencyKey,
      ...(resendEmailId ? { resendEmailId } : {}),
      ...(errorMessage ? { errorMessage } : {}),
    });

    return {
      ok: true,
      notificationId: notificationRef.id,
      emailStatus,
      isNewDevice,
      isNewLocation,
      approximateLocation,
    };
  }
);

/**
 * Cloud Function (2nd Gen): assignUserRole (Admin-only)
 * - Enforces caller is authenticated Admin in Firebase Auth custom claims or Firestore
 * - Sets both Firebase Auth custom claims and Firestore users/{targetUid}.role
 */
export const assignUserRole = onCall(
  {
    region: 'asia-south1',
    timeoutSeconds: 20,
    memory: '256MiB',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    const callerUid = request.auth.uid;
    const callerDoc = await db.collection('users').doc(callerUid).get();
    const callerRole = request.auth.token.role || callerDoc.data()?.role;

    if (callerRole !== 'admin') {
      throw new HttpsError(
        'permission-denied',
        'Only authorized System Admins can assign privileged roles.'
      );
    }

    const targetUid = sanitizeText(request.data?.targetUid, '', 128);
    const nextRole = request.data?.role as UserRole;

    if (!targetUid || !ALLOWED_ROLES.includes(nextRole)) {
      throw new HttpsError('invalid-argument', 'Valid targetUid and role are required.');
    }

    await admin.auth().setCustomUserClaims(targetUid, { role: nextRole });
    await db.collection('users').doc(targetUid).set(
      {
        role: nextRole,
        roleUpdatedAt: new Date().toISOString(),
        roleUpdatedBy: callerUid,
      },
      { merge: true }
    );

    return { ok: true, targetUid, role: nextRole };
  }
);
