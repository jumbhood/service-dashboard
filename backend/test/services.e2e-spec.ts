import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/filters/http-exception.filter';

/**
 * E2E — Services
 *
 * Creates an isolated org ("e2e-services-test") with one admin user.
 * All data is cleaned up in afterAll via cascade delete on the org.
 */
describe('Services (e2e)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let orgId: string;
  let adminAgent: request.SuperAgentTest;

  const ORG_SLUG = 'e2e-services-test';
  const ADMIN_EMAIL = 'e2e-services-admin@test.local';
  const ADMIN_PASS = 'e2epassword123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    ds = app.get(DataSource);

    // Create isolated test org
    const [org] = await ds.query(
      `INSERT INTO organizations (id, name, slug, "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), 'E2E Services Org', $1, NOW(), NOW())
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [ORG_SLUG],
    );
    orgId = org.id;

    // Create admin user
    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash(ADMIN_PASS, 10);
    await ds.query(
      `INSERT INTO users (id, email, "passwordHash", role, "organizationId", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, $2, 'ADMIN', $3, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "organizationId" = EXCLUDED."organizationId"`,
      [ADMIN_EMAIL, hash, orgId],
    );

    // Authenticate admin agent
    adminAgent = request.agent(app.getHttpServer());
    await adminAgent.post('/auth/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASS });
  });

  afterAll(async () => {
    // Cascade deletes services, versions, users
    await ds.query(`DELETE FROM organizations WHERE slug = $1`, [ORG_SLUG]);
    await app.close();
  });

  // ── Role enforcement ─────────────────────────────────────────────────────────

  describe('Role enforcement', () => {
    it('unauthenticated POST /services returns 403 (treated as guest)', async () => {
      await request(app.getHttpServer())
        .post('/services')
        .send({ name: 'Unauthorized Service' })
        .expect(403);
    });
  });

  // ── CRUD + publish filter ────────────────────────────────────────────────────

  describe('Service CRUD and visibility', () => {
    let serviceId: string;

    it('admin creates a service (starts unpublished)', async () => {
      const res = await adminAgent
        .post('/services')
        .send({ name: 'E2E Test Service' })
        .expect(201);

      serviceId = res.body.id;
      expect(res.body.name).toBe('E2E Test Service');
      expect(res.body.published).toBe(false);
    });

    it('unauthenticated user cannot see the unpublished service in list', async () => {
      const res = await request(app.getHttpServer()).get(`/services?orgSlug=${ORG_SLUG}`).expect(200);
      const ids = res.body.data.map((s: any) => s.id);
      expect(ids).not.toContain(serviceId);
    });

    it('admin sees the unpublished service in list', async () => {
      const res = await adminAgent.get('/services').expect(200);
      const ids = res.body.data.map((s: any) => s.id);
      expect(ids).toContain(serviceId);
    });

    it('unauthenticated user cannot GET an unpublished service directly (404)', async () => {
      await request(app.getHttpServer()).get(`/services/${serviceId}`).expect(404);
    });

    it('admin can GET the unpublished service directly', async () => {
      const res = await adminAgent.get(`/services/${serviceId}`).expect(200);
      expect(res.body.id).toBe(serviceId);
    });

    it('admin publishes the service', async () => {
      const res = await adminAgent
        .patch(`/services/${serviceId}/publish`)
        .expect(200);
      expect(res.body.published).toBe(true);
    });

    it('unauthenticated user now sees the published service', async () => {
      const res = await request(app.getHttpServer()).get(`/services?orgSlug=${ORG_SLUG}`).expect(200);
      const ids = res.body.data.map((s: any) => s.id);
      expect(ids).toContain(serviceId);
    });

    it('admin can filter by published=false and not see it', async () => {
      const res = await adminAgent.get('/services?published=false').expect(200);
      const ids = res.body.data.map((s: any) => s.id);
      expect(ids).not.toContain(serviceId);
    });

    it('admin renames the service', async () => {
      const res = await adminAgent
        .put(`/services/${serviceId}`)
        .send({ name: 'E2E Renamed Service' })
        .expect(200);
      expect(res.body.name).toBe('E2E Renamed Service');
    });

    it('returns 400 when name is missing on create', async () => {
      const res = await adminAgent.post('/services').send({}).expect(400);
      expect(res.body.statusCode).toBe(400);
    });

    it('admin deletes the service (204)', async () => {
      await adminAgent.delete(`/services/${serviceId}`).expect(204);
    });

    it('deleted service returns 404', async () => {
      await adminAgent.get(`/services/${serviceId}`).expect(404);
    });
  });

  // ── Pagination ───────────────────────────────────────────────────────────────

  describe('Pagination', () => {
    const createdIds: string[] = [];

    beforeAll(async () => {
      for (let i = 1; i <= 5; i++) {
        const res = await adminAgent
          .post('/services')
          .send({ name: `Pagination Service ${i}` });
        createdIds.push(res.body.id);
      }
    });

    afterAll(async () => {
      for (const id of createdIds) {
        await adminAgent.delete(`/services/${id}`);
      }
    });

    it('returns correct meta for page 1 limit 2', async () => {
      const res = await adminAgent
        .get('/services?page=1&limit=2')
        .expect(200);

      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.data.length).toBeLessThanOrEqual(2);
      expect(res.body.meta.total).toBeGreaterThanOrEqual(5);
      expect(res.body.meta.totalPages).toBeGreaterThanOrEqual(3);
    });

    it('page 2 returns different services than page 1', async () => {
      const page1 = await adminAgent.get('/services?page=1&limit=2');
      const page2 = await adminAgent.get('/services?page=2&limit=2');

      const ids1 = page1.body.data.map((s: any) => s.id);
      const ids2 = page2.body.data.map((s: any) => s.id);
      const overlap = ids1.filter((id: string) => ids2.includes(id));
      expect(overlap).toHaveLength(0);
    });
  });

  // ── Search ───────────────────────────────────────────────────────────────────

  describe('Search', () => {
    let searchServiceId: string;

    beforeAll(async () => {
      const res = await adminAgent
        .post('/services')
        .send({ name: 'UniqueSearchableXYZ' });
      searchServiceId = res.body.id;
    });

    afterAll(async () => {
      await adminAgent.delete(`/services/${searchServiceId}`);
    });

    it('finds service by name search', async () => {
      const res = await adminAgent
        .get('/services?search=UniqueSearchableXYZ')
        .expect(200);
      expect(res.body.data.some((s: any) => s.id === searchServiceId)).toBe(true);
    });

    it('returns empty for no-match search', async () => {
      const res = await adminAgent
        .get('/services?search=ZZZNOMATCHZZZXXX')
        .expect(200);
      expect(res.body.data).toHaveLength(0);
      expect(res.body.meta.total).toBe(0);
    });
  });

  // ── Stats ────────────────────────────────────────────────────────────────────

  describe('GET /services/stats', () => {
    it('returns total, published, unpublished counts', async () => {
      const res = await adminAgent.get('/services/stats').expect(200);
      expect(typeof res.body.total).toBe('number');
      expect(typeof res.body.published).toBe('number');
      expect(typeof res.body.unpublished).toBe('number');
      expect(res.body.total).toBe(res.body.published + res.body.unpublished);
    });

    it('unauthenticated user cannot access stats (403)', async () => {
      await request(app.getHttpServer()).get('/services/stats').expect(403);
    });
  });

  // ── Org isolation ────────────────────────────────────────────────────────────

  describe('Org isolation', () => {
    let otherOrgId: string;
    let otherServiceId: string;
    const OTHER_SLUG = 'e2e-isolation-other';
    const OTHER_ADMIN_EMAIL = 'e2e-isolation-admin@test.local';

    beforeAll(async () => {
      // Create a second org
      const [org] = await ds.query(
        `INSERT INTO organizations (id, name, slug, "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), 'E2E Other Org', $1, NOW(), NOW())
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [OTHER_SLUG],
      );
      otherOrgId = org.id;

      // Create admin user for the other org
      const bcrypt = await import('bcrypt');
      const hash = await bcrypt.hash('otherpassword123', 10);
      await ds.query(
        `INSERT INTO users (id, email, "passwordHash", role, "organizationId", "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), $1, $2, 'ADMIN', $3, NOW(), NOW())
         ON CONFLICT (email) DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "organizationId" = EXCLUDED."organizationId"`,
        [OTHER_ADMIN_EMAIL, hash, otherOrgId],
      );

      // Log in as the other org's admin and create a service
      const otherAgent = request.agent(app.getHttpServer());
      await otherAgent.post('/auth/login').send({ email: OTHER_ADMIN_EMAIL, password: 'otherpassword123' });
      const res = await otherAgent.post('/services').send({ name: 'Other Org Service' });
      otherServiceId = res.body.id;
    });

    afterAll(async () => {
      await ds.query(`DELETE FROM organizations WHERE slug = $1`, [OTHER_SLUG]);
    });

    it('admin of org A cannot see org B services', async () => {
      const res = await adminAgent.get('/services').expect(200);
      const ids = res.body.data.map((s: any) => s.id);
      expect(ids).not.toContain(otherServiceId);
    });

    it('admin of org A gets 404 when accessing org B service by ID', async () => {
      await adminAgent.get(`/services/${otherServiceId}`).expect(404);
    });
  });
});
