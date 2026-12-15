import { UserRole } from '../../types';

export const PUBLIC_AUTH_ROUTES = [
  '/login',
  '/signup',
  '/verify-email',
  '/forgot-password',
  '/unauthorized',
];

export const ALL_ROLES: UserRole[] = ['citizen', 'farmer', 'worker', 'authority', 'admin'];

const AUTHENTICATED_ROUTE_PREFIXES = ['/admin', '/ruralfix/authority', '/ruralfix/worker'];

export function isAuthenticationRequiredPath(pathname: string): boolean {
  return AUTHENTICATED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'citizen':
      return '/ruralfix';
    case 'farmer':
      return '/agro';
    case 'worker':
      return '/ruralfix/worker';
    case 'authority':
      return '/ruralfix/authority';
    case 'admin':
      return '/admin';
    default:
      return '/ruralfix';
  }
}

export const ROUTE_PERMISSIONS: { prefix: string; roles: UserRole[] }[] = [
  { prefix: '/admin', roles: ['admin'] },
  { prefix: '/ruralfix/authority', roles: ['authority', 'admin'] },
  { prefix: '/ruralfix/worker', roles: ['worker', 'admin'] },
  { prefix: '/ruralfix', roles: ['citizen', 'farmer', 'authority', 'admin'] },
  { prefix: '/agro', roles: ['farmer', 'citizen', 'authority', 'admin'] },
  { prefix: '/reports', roles: ['authority', 'admin', 'citizen', 'farmer'] },
  { prefix: '/map', roles: ALL_ROLES },
  { prefix: '/ai-assistant', roles: ALL_ROLES },
  { prefix: '/', roles: ALL_ROLES },
];

export function isRoleAuthorizedForPath(role: UserRole, pathname: string): boolean {
  if (PUBLIC_AUTH_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`))) {
    return true;
  }

  // Match longest prefix first
  const matched = [...ROUTE_PERMISSIONS]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((rule) =>
      rule.prefix === '/'
        ? pathname === '/'
        : pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
    );

  if (!matched) return true;
  return matched.roles.includes(role);
}
