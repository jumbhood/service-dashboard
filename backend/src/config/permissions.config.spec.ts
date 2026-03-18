import { hasPermission, Role } from './permissions.config';

describe('hasPermission', () => {
  // ── ACCOUNT_MANAGER ────────────────────────────────────────────────────────
  describe('ACCOUNT_MANAGER', () => {
    it('allows any GET request (wildcard)', () => {
      expect(hasPermission(Role.ACCOUNT_MANAGER, 'GET', '/services')).toBe(true);
    });

    it('allows any POST request (wildcard)', () => {
      expect(hasPermission(Role.ACCOUNT_MANAGER, 'POST', '/organizations')).toBe(true);
    });

    it('allows any DELETE request (wildcard)', () => {
      expect(hasPermission(Role.ACCOUNT_MANAGER, 'DELETE', '/services/some-uuid')).toBe(true);
    });

    it('allows arbitrary paths not in any other role list', () => {
      expect(hasPermission(Role.ACCOUNT_MANAGER, 'GET', '/some/random/path')).toBe(true);
    });
  });

  // ── ADMIN ──────────────────────────────────────────────────────────────────
  describe('ADMIN', () => {
    it('allows GET /services', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/services')).toBe(true);
    });

    it('allows POST /services', () => {
      expect(hasPermission(Role.ADMIN, 'POST', '/services')).toBe(true);
    });

    it('allows DELETE /services/:id with an actual id', () => {
      expect(hasPermission(Role.ADMIN, 'DELETE', '/services/abc-123')).toBe(true);
    });

    it('allows GET /auth/profile', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/auth/profile')).toBe(true);
    });

    it('allows GET /organizations/by-slug/:slug with an actual slug', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/organizations/by-slug/my-org')).toBe(true);
    });

    it('allows GET /services/:id', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/services/uuid-here')).toBe(true);
    });

    it('allows PATCH /services/:id/publish', () => {
      expect(hasPermission(Role.ADMIN, 'PATCH', '/services/uuid-here/publish')).toBe(true);
    });

    it('allows PUT /services/:id/versions/:vid', () => {
      expect(hasPermission(Role.ADMIN, 'PUT', '/services/svc-1/versions/v-1')).toBe(true);
    });

    it('blocks GET /organizations (ACCOUNT_MANAGER only route)', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/organizations')).toBe(false);
    });

    it('blocks POST /organizations (ACCOUNT_MANAGER only route)', () => {
      expect(hasPermission(Role.ADMIN, 'POST', '/organizations')).toBe(false);
    });

    it('blocks DELETE /organizations/:id (ACCOUNT_MANAGER only route)', () => {
      expect(hasPermission(Role.ADMIN, 'DELETE', '/organizations/org-1')).toBe(false);
    });
  });

  // ── GUEST ──────────────────────────────────────────────────────────────────
  describe('GUEST', () => {
    it('allows GET /services', () => {
      expect(hasPermission(Role.GUEST, 'GET', '/services')).toBe(true);
    });

    it('allows GET /services/:id with an actual id', () => {
      expect(hasPermission(Role.GUEST, 'GET', '/services/some-uuid')).toBe(true);
    });

    it('allows GET /services/:id/versions', () => {
      expect(hasPermission(Role.GUEST, 'GET', '/services/some-uuid/versions')).toBe(true);
    });

    it('allows GET /services/:id/versions/:vid', () => {
      expect(hasPermission(Role.GUEST, 'GET', '/services/svc-1/versions/v-1')).toBe(true);
    });

    it('blocks POST /services', () => {
      expect(hasPermission(Role.GUEST, 'POST', '/services')).toBe(false);
    });

    it('blocks DELETE /services/:id', () => {
      expect(hasPermission(Role.GUEST, 'DELETE', '/services/some-uuid')).toBe(false);
    });

    it('blocks PUT /services/:id', () => {
      expect(hasPermission(Role.GUEST, 'PUT', '/services/some-uuid')).toBe(false);
    });

    it('blocks PATCH /services/:id/publish', () => {
      expect(hasPermission(Role.GUEST, 'PATCH', '/services/some-uuid/publish')).toBe(false);
    });

    it('blocks GET /auth/profile', () => {
      expect(hasPermission(Role.GUEST, 'GET', '/auth/profile')).toBe(false);
    });

    it('blocks GET /organizations/by-slug/anything when missing from list — actually allowed', () => {
      // GUEST does have GET /organizations/by-slug/:slug in its list
      expect(hasPermission(Role.GUEST, 'GET', '/organizations/by-slug/my-org')).toBe(true);
    });
  });

  // ── Pattern matching ────────────────────────────────────────────────────────
  describe('pattern matching with :param segments', () => {
    it(':id matches any non-empty non-slash segment', () => {
      expect(hasPermission(Role.ADMIN, 'GET', '/services/abc')).toBe(true);
      expect(hasPermission(Role.ADMIN, 'GET', '/services/123-456-uuid')).toBe(true);
    });

    it(':id does NOT match across slashes (sub-paths without the suffix are blocked)', () => {
      // /services/abc/extra is not a listed pattern for GUEST
      expect(hasPermission(Role.GUEST, 'GET', '/services/abc/extra')).toBe(false);
    });

    it('literal pattern /services does not match /services/anything for POST', () => {
      // POST /services/:id is not in GUEST list
      expect(hasPermission(Role.GUEST, 'POST', '/services/some-id')).toBe(false);
    });

    it('nested double params are matched correctly', () => {
      // PUT /services/:id/versions/:vid — both segments are dynamic
      expect(hasPermission(Role.ADMIN, 'PUT', '/services/svc-uuid/versions/ver-uuid')).toBe(true);
    });

    it('method is case-insensitive', () => {
      expect(hasPermission(Role.ADMIN, 'get', '/services')).toBe(true);
      expect(hasPermission(Role.ADMIN, 'delete', '/services/abc')).toBe(true);
    });
  });

  // ── Unknown role ────────────────────────────────────────────────────────────
  describe('unknown role', () => {
    it('returns false for an unknown role string', () => {
      expect(hasPermission('UNKNOWN_ROLE' as Role, 'GET', '/services')).toBe(false);
    });
  });
});
