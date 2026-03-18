import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/filters/http-exception.filter';

/**
 * E2E — Auth flows
 *
 * Uses the real database. Creates a throwaway org + admin user in beforeAll,
 * deletes them in afterAll. Org slug: "e2e-auth-test".
 */
describe('Auth (e2e)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let orgId: string;

  const ORG_SLUG = 'e2e-auth-test';
  const ADMIN_EMAIL = 'e2e-auth-admin@test.local';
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
       VALUES (gen_random_uuid(), 'E2E Auth Org', $1, NOW(), NOW())
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [ORG_SLUG],
    );
    orgId = org.id;

    // Create test admin user (bcrypt hash of ADMIN_PASS)
    const bcrypt = await import('bcrypt');
    const hash = await bcrypt.hash(ADMIN_PASS, 10);
    await ds.query(
      `INSERT INTO users (id, email, "passwordHash", role, "organizationId", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, $2, 'ADMIN', $3, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "organizationId" = EXCLUDED."organizationId"`,
      [ADMIN_EMAIL, hash, orgId],
    );
  });

  afterAll(async () => {
    await ds.query(`DELETE FROM organizations WHERE slug = $1`, [ORG_SLUG]);
    await app.close();
  });

  // ── Login ───────────────────────────────────────────────────────────────────

  describe('POST /auth/login', () => {
    it('returns user info and sets access_token cookie', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASS })
        .expect(200);

      expect(res.body.user.email).toBe(ADMIN_EMAIL);
      expect(res.body.user.role).toBe('ADMIN');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.headers['set-cookie'][0]).toMatch(/access_token=/);
    });

    it('returns 401 for wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: ADMIN_EMAIL, password: 'wrongpassword' })
        .expect(401);
    });

    it('returns 401 for unknown email', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nobody@nowhere.com', password: 'anything123' })
        .expect(401);
    });

    it('returns 400 for invalid email format', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'not-an-email', password: 'password123' })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
    });
  });

  // ── /auth/me ────────────────────────────────────────────────────────────────

  describe('GET /auth/me', () => {
    it('returns payload for a logged-in admin', async () => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/auth/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASS });

      const res = await agent.get('/auth/me').expect(200);
      expect(res.body.email).toBe(ADMIN_EMAIL);
      expect(res.body.role).toBe('ADMIN');
      expect(res.body.orgSlug).toBe(ORG_SLUG);
    });

    it('returns empty payload with no token (unauthenticated treated as guest)', async () => {
      const res = await request(app.getHttpServer()).get('/auth/me').expect(200);
      expect(res.body.role).toBeUndefined();
    });
  });

  // ── /auth/profile ───────────────────────────────────────────────────────────

  describe('GET /auth/profile', () => {
    it('returns full profile for admin', async () => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/auth/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASS });

      const res = await agent.get('/auth/profile').expect(200);
      expect(res.body.email).toBe(ADMIN_EMAIL);
      expect(res.body.orgSlug).toBe(ORG_SLUG);
      expect(res.body.createdAt).toBeDefined();
    });

  });

  // ── Logout ──────────────────────────────────────────────────────────────────

  describe('POST /auth/logout', () => {
    it('clears the access_token cookie', async () => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/auth/login').send({ email: ADMIN_EMAIL, password: ADMIN_PASS });

      const res = await agent.post('/auth/logout').expect(200);
      const raw = res.headers['set-cookie'] ?? [];
      const cookies: string[] = Array.isArray(raw) ? raw : [raw];
      const tokenCookie = cookies.find((c) => c.startsWith('access_token='));
      // Cookie should be cleared (empty value or Max-Age=0)
      expect(tokenCookie).toMatch(/access_token=;|Max-Age=0/);
    });
  });
});
