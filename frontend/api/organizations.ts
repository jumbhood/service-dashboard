import fetchClient from './fetchClient';
import { Organization, User } from '../types';

export interface OrgInfo {
  id: string;
  name: string;
  slug: string;
}

export async function getOrgBySlug(slug: string): Promise<OrgInfo> {
  return fetchClient<OrgInfo>(`/organizations/by-slug/${slug}`);
}

export async function getOrgById(id: string): Promise<Organization> {
  return fetchClient<Organization>(`/organizations/${id}`);
}

export async function listOrgs(): Promise<Organization[]> {
  return fetchClient<Organization[]>('/organizations');
}

export async function createOrg(data: { name: string; slug: string }): Promise<Organization> {
  return fetchClient<Organization>('/organizations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function listOrgUsers(orgId: string): Promise<User[]> {
  return fetchClient<User[]>(`/organizations/${orgId}/users`);
}

export async function createOrgUser(
  orgId: string,
  data: { email: string; password: string; role: 'ADMIN' },
): Promise<User> {
  return fetchClient<User>(`/organizations/${orgId}/users`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function removeOrgUser(orgId: string, userId: string): Promise<void> {
  return fetchClient<void>(`/organizations/${orgId}/users/${userId}`, {
    method: 'DELETE',
  });
}
