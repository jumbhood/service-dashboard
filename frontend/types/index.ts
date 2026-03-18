export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  role: 'ACCOUNT_MANAGER' | 'ADMIN';
  organizationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  name: string;
  published: boolean;
  organizationId: string;
  latestDescription: string | null;
  versionCount: number;
  createdAt: string;
}

export interface Version {
  id: string;
  serviceId: string;
  versionNumber: string;
  description: string | null;
  apiSchema: object | null;
  releasedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuthUser {
  sub: string;
  email: string;
  role: 'ACCOUNT_MANAGER' | 'ADMIN';
  organizationId: string;
  orgSlug: string;
}
