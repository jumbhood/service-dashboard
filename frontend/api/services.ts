import fetchClient from './fetchClient';
import { Service, PaginatedResponse } from '../types';

export interface ListServicesParams {
  search?: string;
  sort?: 'name' | 'createdAt' | 'versionCount';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  published?: boolean;
  orgSlug?: string;
}

export async function listServices(
  params: ListServicesParams = {},
): Promise<PaginatedResponse<Service>> {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.sort) qs.set('sort', params.sort);
  if (params.order) qs.set('order', params.order);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.published !== undefined) qs.set('published', String(params.published));
  if (params.orgSlug) qs.set('orgSlug', params.orgSlug);

  const query = qs.toString() ? `?${qs}` : '';
  return fetchClient<PaginatedResponse<Service>>(`/services${query}`);
}

export async function getService(id: string, orgSlug?: string): Promise<Service> {
  const query = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  return fetchClient<Service>(`/services/${id}${query}`);
}

export async function createService(name: string): Promise<Service> {
  return fetchClient<Service>('/services', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function updateService(id: string, name: string): Promise<Service> {
  return fetchClient<Service>(`/services/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

export async function deleteService(id: string): Promise<void> {
  return fetchClient<void>(`/services/${id}`, { method: 'DELETE' });
}

export async function togglePublish(id: string): Promise<Service> {
  return fetchClient<Service>(`/services/${id}/publish`, { method: 'PATCH' });
}

export interface ServiceStats {
  total: number;
  published: number;
  unpublished: number;
}

export async function getServiceStats(orgSlug?: string): Promise<ServiceStats> {
  const query = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  return fetchClient<ServiceStats>(`/services/stats${query}`);
}
