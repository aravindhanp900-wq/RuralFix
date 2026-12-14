'use client';

const DEVICE_ID_STORAGE_KEY = 'ruralfix_device_id_v1';

export interface BrowserDeviceInfo {
  deviceId: string;
  browser: string;
  deviceName: string;
}

function generateRandomDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-ssr';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.length >= 16) {
      return existing;
    }
    const created = generateRandomDeviceId();
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateRandomDeviceId();
  }
}

export function parseBrowserAndDevice(): BrowserDeviceInfo {
  const deviceId = getOrCreateDeviceId();
  if (typeof navigator === 'undefined') {
    return { deviceId, browser: 'Unknown Browser', deviceName: 'Unknown Device' };
  }

  const ua = navigator.userAgent || '';

  let browser = 'Web Browser';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Apple Safari';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android Mobile';
  else if (/iPhone/i.test(ua)) os = 'iPhone (iOS)';
  else if (/iPad/i.test(ua)) os = 'iPad (iPadOS)';
  else if (/Windows/i.test(ua)) os = 'Windows PC';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return {
    deviceId,
    browser,
    deviceName: `${os} (${browser})`,
  };
}
