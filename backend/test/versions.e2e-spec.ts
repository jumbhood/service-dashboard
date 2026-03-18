import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/filters/http-exception.filter';

/**
 * E2E — Versions
 *
 * Creates an isolated org ("e2e-versions-test") with a published and an
 * unpublished service. All data cleaned up in afterAll.
 */
describe('Versions (e2e)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let orgId: string;
  let adminAgent: request.SuperAgentTest;
  let publishedServiceId: string;
  let unpublishedServiceId: string;

  const ORG_SLUG = 'e2e-versions-test';
  const ADMIN_EMAIL = 'e2e-versions-admin@test.local';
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

    // Create test org
    const [org] = await ds.query(
      `INSERT INTO organizations (id, name, slug, "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), 'E2E Versions Org', $1, NOW(), NOW())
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

    // Create one published and one unpublished service
    const pub = await adminAgent.post('/services').send({ name: 'Published Svc' });
    publishedServiceId = pub.body.id;
    await adminAgent.patch(`/services/${publishedServiceId}/publish`);

    const unpub = await adminAgent.post('/services').send({ name: 'Unpublished Svc' });
    unpublishedServiceId = unpub.body.id;
  });

  afterAll(async () => {
    await ds.query(`DELETE FROM organizations WHERE slug = $1`, [ORG_SLUG]);
    await app.close();
  });

  // ── CRUD ─────────────────────────────────────────────────────────────────────

  describe('Version CRUD (admin)', () => {
    let versionId: string;

    it('creates a version on the published service', async () => {
      const res = await adminAgent
        .post(`/services/${publishedServiceId}/versions`)
        .send({
          versionNumber: '1.0.0',
          releasedAt: '2024-01-01T00:00:00.000Z',
          description: 'Initial release',
        })
        .expect(201);

      versionId = res.body.id;
      expect(res.body.versionNumber).toBe('1.0.0');
      expect(res.body.description).toBe('Initial release');
    });

    it('lists versions sorted by releasedAt DESC', async () => {
      // Add a second version with older date to test sort order
      await adminAgent.post(`/services/${publishedServiceId}/versions`).send({
        versionNumber: '0.9.0',
        releasedAt: '2023-06-01T00:00:00.000Z',
      });

      const res = await adminAgent
        .get(`/services/${publishedServiceId}/versions`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(2);
      // First item should be the newer release
      expect(new Date(res.body[0].releasedAt).getTime()).toBeGreaterThan(
        new Date(res.body[1].releasedAt).getTime(),
      );
    });

    it('gets a specific version', async () => {
      const res = await adminAgent
        .get(`/services/${publishedServiceId}/versions/${versionId}`)
        .expect(200);

      expect(res.body.id).toBe(versionId);
    });

    it('updates a version', async () => {
      const res = await adminAgent
        .put(`/services/${publishedServiceId}/versions/${versionId}`)
        .send({ description: 'Updated description', versionNumber: '1.0.1' })
        .expect(200);

      expect(res.body.versionNumber).toBe('1.0.1');
      expect(res.body.description).toBe('Updated description');
    });

    it('deletes a version (204)', async () => {
      await adminAgent
        .delete(`/services/${publishedServiceId}/versions/${versionId}`)
        .expect(204);
    });

    it('deleted version returns 404', async () => {
      await adminAgent
        .get(`/services/${publishedServiceId}/versions/${versionId}`)
        .expect(404);
    });

    it('returns 400 when versionNumber is missing', async () => {
      const res = await adminAgent
        .post(`/services/${publishedServiceId}/versions`)
        .send({ releasedAt: '2024-01-01T00:00:00.000Z' })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
    });

    it('returns 400 when releasedAt is not a valid date string', async () => {
      const res = await adminAgent
        .post(`/services/${publishedServiceId}/versions`)
        .send({ versionNumber: '2.0.0', releasedAt: 'not-a-date' })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
    });
  });

  // ── Unauthenticated access ────────────────────────────────────────────────────

  describe('Unauthenticated access to versions', () => {
    let publicVersionId: string;

    beforeAll(async () => {
      const res = await adminAgent
        .post(`/services/${publishedServiceId}/versions`)
        .send({ versionNumber: 'public-test-v1', releasedAt: '2024-03-01T00:00:00.000Z' });
      publicVersionId = res.body.id;
    });

    afterAll(async () => {
      await adminAgent.delete(`/services/${publishedServiceId}/versions/${publicVersionId}`);
    });

    it('unauthenticated user can list versions of a published service', async () => {
      const res = await request(app.getHttpServer())
        .get(`/services/${publishedServiceId}/versions`)
        .expect(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('unauthenticated user can GET a specific version of a published service', async () => {
      const res = await request(app.getHttpServer())
        .get(`/services/${publishedServiceId}/versions/${publicVersionId}`)
        .expect(200);
      expect(res.body.id).toBe(publicVersionId);
    });

    it('unauthenticated user cannot list versions of an unpublished service (404)', async () => {
      await request(app.getHttpServer())
        .get(`/services/${unpublishedServiceId}/versions`)
        .expect(404);
    });

    it('unauthenticated user cannot create a version (403)', async () => {
      await request(app.getHttpServer())
        .post(`/services/${publishedServiceId}/versions`)
        .send({ versionNumber: '99.0.0', releasedAt: '2024-01-01T00:00:00.000Z' })
        .expect(403);
    });

    it('unauthenticated user cannot delete a version (403)', async () => {
      await request(app.getHttpServer())
        .delete(`/services/${publishedServiceId}/versions/${publicVersionId}`)
        .expect(403);
    });
  });
});
