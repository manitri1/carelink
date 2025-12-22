import { UserRole } from './types';

const permissions = [
  'dashboard:read',
  'patient:read',
  'patient:write',
  'location:read',
  'alert:read',
  'alert:write',
  'report:create',
  'report:read',
  'report:write',
  'system:read',
  'community:read',
  'community:write',
] as const;

export type Permission = (typeof permissions)[number];

export const RolePermissions: Record<UserRole, Permission[]> = {
  [UserRole.CAREGIVER]: [
    'dashboard:read',
    'patient:read',
    'patient:write',
    'location:read',
    'alert:read',
    'alert:write',
    'report:create',
  ],
  [UserRole.OPERATOR]: [
    'dashboard:read',
    'patient:read',
    'location:read',
    'alert:read',
    'alert:write',
    'report:read',
    'report:write',
    'system:read',
  ],
  [UserRole.USER]: [
    'dashboard:read',
    'community:read',
    'community:write',
    'report:create',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return RolePermissions[role]?.includes(permission) ?? false;
}

export function requirePermission(role: UserRole, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Permission denied: ${permission} for role ${role}`);
  }
}

export function canAccessRoute(role: UserRole, route: string): boolean {
  const routePermissions: Record<string, Permission[]> = {
    '/dashboard': ['dashboard:read'],
    '/caregiver': ['patient:read'],
    '/device/check': ['patient:read'],
    '/community': ['community:read'],
    '/settings': ['dashboard:read'],
    '/support': ['dashboard:read'],
  };

  // 정확한 경로 매칭
  if (routePermissions[route]) {
    const requiredPermissions = routePermissions[route];
    return requiredPermissions.some((perm) => hasPermission(role, perm));
  }

  // 하위 경로 매칭 (예: /caregiver/register는 /caregiver 권한 사용)
  for (const [baseRoute, permissions] of Object.entries(routePermissions)) {
    if (route.startsWith(baseRoute + '/') || route === baseRoute) {
      return permissions.some((perm) => hasPermission(role, perm));
    }
  }

  // 매칭되는 경로가 없으면 접근 허용 (새로운 경로는 기본적으로 허용)
  return true;
}

