import fetchClient from './fetchClient';
import { AuthUser } from '../types';

export async function getMe(): Promise<AuthUser> {
  return fetchClient<AuthUser>('/auth/me');
}

export async function login(email: string, password: string) {
  return fetchClient<{ user: Partial<AuthUser> }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function logout() {
  return fetchClient('/auth/logout', { method: 'POST' });
}

export interface UserProfile {
  id: string;
  email: string;
  role: string;
  orgSlug: string | null;
  organizationId: string | null;
  createdAt: string;
}

export async function getProfile(): Promise<UserProfile> {
  return fetchClient<UserProfile>('/auth/profile');
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return fetchClient('/auth/me/password', {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
