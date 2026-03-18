import * as path from 'path';
import * as fs from 'fs';

export enum Role {
  ACCOUNT_MANAGER = 'ACCOUNT_MANAGER',
  ADMIN = 'ADMIN',
  GUEST = 'GUEST',
}

// Permissions are stored in permissions.json — edit that file to change access rules.
// No code change or redeploy needed; restart the server to pick up changes.
function loadPermissions(): Record<string, string[]> {
  const filePath = path.resolve(__dirname, 'permissions.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

export const PERMISSIONS: Record<Role, string[]> = loadPermissions() as Record<Role, string[]>;

// Returns true if the role has permission to call the given method + path.
export function hasPermission(role: Role, method: string, path: string): boolean {
  const allowed = PERMISSIONS[role];
  if (!allowed) return false;
  if (allowed.includes('*')) return true;

  const target = `${method.toUpperCase()} ${path}`;
  return allowed.some((pattern) => matchPattern(pattern, target));
}

function matchPattern(pattern: string, target: string): boolean {
  // Convert pattern like 'GET /services/:id/versions/:vid'
  // into a regex: 'GET /services/[^/]+/versions/[^/]+'
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([a-zA-Z]+)/g, '[^/]+');
  return new RegExp(`^${escaped}$`).test(target);
}
