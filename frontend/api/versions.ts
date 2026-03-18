import fetchClient from './fetchClient';
import { Version } from '../types';

export async function listVersions(serviceId: string, orgSlug?: string): Promise<Version[]> {
  const query = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  return fetchClient<Version[]>(`/services/${serviceId}/versions${query}`);
}

export async function getVersion(serviceId: string, versionId: string, orgSlug?: string): Promise<Version> {
  const query = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  return fetchClient<Version>(`/services/${serviceId}/versions/${versionId}${query}`);
}

export async function createVersion(
  serviceId: string,
  data: {
    versionNumber: string;
    description?: string;
    apiSchema?: object;
    releasedAt: string;
  },
): Promise<Version> {
  return fetchClient<Version>(`/services/${serviceId}/versions`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateVersion(
  serviceId: string,
  versionId: string,
  data: Partial<{
    versionNumber: string;
    description: string;
    apiSchema: object;
    releasedAt: string;
  }>,
): Promise<Version> {
  return fetchClient<Version>(`/services/${serviceId}/versions/${versionId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteVersion(serviceId: string, versionId: string): Promise<void> {
  return fetchClient<void>(`/services/${serviceId}/versions/${versionId}`, {
    method: 'DELETE',
  });
}
