import { AppDataSource } from './data-source';
import { getSchema } from './seed-schemas';
import { Organization } from './entities/organization.entity';
import { User, UserRole } from './entities/user.entity';
import { Service } from './entities/service.entity';
import { Version } from './entities/version.entity';
import * as bcrypt from 'bcrypt';

async function seed() {
  await AppDataSource.initialize();
  console.log('Connected to database.');

  const orgRepo = AppDataSource.getRepository(Organization);
  const userRepo = AppDataSource.getRepository(User);
  const serviceRepo = AppDataSource.getRepository(Service);
  const versionRepo = AppDataSource.getRepository(Version);

  // ── Account Manager (from env) ────────────────────────────────────────────
  const amEmail = process.env.SEED_ACCOUNT_MANAGER_EMAIL || 'admin@system.local';
  const amPassword = process.env.SEED_ACCOUNT_MANAGER_PASSWORD || 'changeme123';

  let accountManager = await userRepo.findOne({ where: { email: amEmail } });
  if (!accountManager) {
    accountManager = userRepo.create({
      email: amEmail,
      passwordHash: await bcrypt.hash(amPassword, 10),
      role: UserRole.ACCOUNT_MANAGER,
      organizationId: null,
    });
    await userRepo.save(accountManager);
    console.log(`Created Account Manager: ${amEmail}`);
  } else {
    console.log(`Account Manager already exists: ${amEmail}`);
  }

  // ── Account Manager (fixed dev account) ───────────────────────────────────
  let devAM = await userRepo.findOne({ where: { email: 'am@test.com' } });
  if (!devAM) {
    devAM = userRepo.create({
      email: 'am@test.com',
      passwordHash: await bcrypt.hash('123456', 10),
      role: UserRole.ACCOUNT_MANAGER,
      organizationId: null,
    });
    await userRepo.save(devAM);
    console.log('Created Account Manager: am@test.com / 123456');
  } else {
    console.log('Account Manager already exists: am@test.com');
  }

  // ── Sample Organization ───────────────────────────────────────────────────
  let org = await orgRepo.findOne({ where: { slug: 'acme-corp' } });
  if (!org) {
    org = orgRepo.create({ name: 'Acme Corp', slug: 'acme-corp' });
    await orgRepo.save(org);
    console.log('Created organization: acme-corp');
  }

  // ── Sample Admin User ─────────────────────────────────────────────────────
  let admin = await userRepo.findOne({ where: { email: 'admin@test.com' } });
  if (!admin) {
    admin = userRepo.create({
      email: 'admin@test.com',
      passwordHash: await bcrypt.hash('123456', 10),
      role: UserRole.ADMIN,
      organizationId: org.id,
    });
    await userRepo.save(admin);
    console.log('Created admin: admin@test.com / 123456');
  }

  // ── Services ──────────────────────────────────────────────────────────────
  const serviceData: {
    name: string;
    published: boolean;
    versions: { number: string; date: string; desc: string }[];
  }[] = [
    // ── Many versions (stress test version nav) ──
    {
      name: 'Payment Gateway',
      published: true,
      versions: [
        { number: '1.0.0', date: '2021-03-01', desc: 'Initial launch with Stripe integration.' },
        { number: '1.1.0', date: '2021-06-15', desc: 'Added PayPal support and webhook retry logic.' },
        { number: '1.2.0', date: '2021-09-20', desc: 'Idempotency keys for duplicate request prevention.' },
        { number: '2.0.0', date: '2022-01-10', desc: 'Full rewrite to support multi-currency settlement.' },
        { number: '2.1.0', date: '2022-05-03', desc: 'Added 3DS2 strong authentication support.' },
        { number: '2.2.0', date: '2022-09-14', desc: 'Fraud scoring integration with risk thresholds.' },
        { number: '3.0.0', date: '2023-02-01', desc: 'Real-time payment rails via ISO 20022 messaging.' },
        { number: '3.1.0', date: '2023-07-22', desc: 'Batch settlement improvements, reduced latency by 40%.' },
        { number: '3.2.0', date: '2023-11-05', desc: 'BNPL (Buy Now Pay Later) provider integrations.' },
        { number: '4.0.0', date: '2024-03-18', desc: 'Microservice split: auth, charge, and refund services.' },
        { number: '4.1.0', date: '2024-07-09', desc: 'Dynamic currency conversion at checkout.' },
        { number: '4.2.0', date: '2025-01-20', desc: 'PCI DSS v4.0 compliance updates and audit logging.' },
      ],
    },
    {
      name: 'Identity & Access',
      published: true,
      versions: [
        { number: '1.0.0', date: '2021-05-01', desc: 'Basic JWT auth with username/password.' },
        { number: '1.1.0', date: '2021-08-12', desc: 'TOTP-based two-factor authentication.' },
        { number: '2.0.0', date: '2022-02-14', desc: 'OAuth 2.0 and OpenID Connect support.' },
        { number: '2.1.0', date: '2022-06-30', desc: 'SSO with SAML 2.0 for enterprise customers.' },
        { number: '2.2.0', date: '2022-10-10', desc: 'Passkey (WebAuthn) support.' },
        { number: '3.0.0', date: '2023-03-05', desc: 'Decentralized identity (DID) experimental support.' },
        { number: '3.1.0', date: '2023-09-18', desc: 'Fine-grained RBAC with attribute-based policies.' },
        { number: '3.2.0', date: '2024-01-22', desc: 'Refresh token rotation and device trust scoring.' },
        { number: '4.0.0', date: '2025-02-10', desc: 'Zero-trust architecture with continuous verification.' },
      ],
    },
    {
      name: 'Notifications',
      published: true,
      versions: [
        { number: '1.0.0', date: '2021-04-01', desc: 'Email notifications via SendGrid.' },
        { number: '1.1.0', date: '2021-07-15', desc: 'SMS via Twilio, templating engine added.' },
        { number: '2.0.0', date: '2022-03-01', desc: 'Push notifications for iOS and Android.' },
        { number: '2.1.0', date: '2022-08-20', desc: 'In-app notification bell with read/unread state.' },
        { number: '3.0.0', date: '2023-05-10', desc: 'Unified delivery pipeline with fallback channels.' },
        { number: '3.1.0', date: '2024-02-14', desc: 'User preference centre and opt-out management.' },
        { number: '3.2.0', date: '2025-01-08', desc: 'AI-powered send-time optimisation.' },
      ],
    },

    // ── Normal versions (3–4) ──
    {
      name: 'Locate Us',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-01-10', desc: 'Initial release with static branch data.' },
        { number: '2.0.0', date: '2023-03-22', desc: 'Real-time ATM availability via live data feed.' },
        { number: '3.0.0', date: '2024-06-01', desc: 'Accessibility filters and opening hours support.' },
      ],
    },
    {
      name: 'FX Rates',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-05-01', desc: 'Daily mid-market rates for 30 currency pairs.' },
        { number: '1.1.0', date: '2022-11-15', desc: 'Intraday rate snapshots every 15 minutes.' },
        { number: '2.0.0', date: '2023-08-10', desc: 'Historical rate time-series up to 10 years.' },
        { number: '2.1.0', date: '2025-01-30', desc: 'Rate alert webhooks and spread configuration.' },
      ],
    },
    {
      name: 'Reporting',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-06-01', desc: 'Monthly statement generation in PDF.' },
        { number: '1.1.0', date: '2022-12-01', desc: 'CSV export and custom date range filtering.' },
        { number: '2.0.0', date: '2024-01-15', desc: 'Async job queue for large report generation.' },
        { number: '2.1.0', date: '2025-02-20', desc: 'Embedded chart support in PDF reports.' },
      ],
    },
    {
      name: 'Customer Profile',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-02-28', desc: 'Basic profile CRUD operations.' },
        { number: '2.0.0', date: '2023-04-11', desc: 'KYC verification integration with third-party provider.' },
        { number: '3.0.0', date: '2024-09-05', desc: 'GDPR right-to-erasure and data portability endpoints.' },
      ],
    },
    {
      name: 'Document Storage',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-08-01', desc: 'S3-backed upload with virus scanning.' },
        { number: '1.1.0', date: '2023-02-10', desc: 'Document versioning and audit trail.' },
        { number: '2.0.0', date: '2024-04-22', desc: 'Automatic expiry, retention policies, and archiving.' },
      ],
    },
    {
      name: 'Audit Log',
      published: true,
      versions: [
        { number: '1.0.0', date: '2023-01-15', desc: 'Append-only event log with basic query API.' },
        { number: '1.1.0', date: '2023-10-01', desc: 'Structured event schema with CloudEvents spec.' },
        { number: '2.0.0', date: '2025-03-01', desc: 'Real-time streaming export to SIEM systems.' },
      ],
    },
    {
      name: 'Contact Us',
      published: true,
      versions: [
        { number: '1.0.0', date: '2022-03-01', desc: 'Basic support ticket creation and status tracking.' },
        { number: '2.0.0', date: '2023-06-15', desc: 'Live chat with agent routing and queue management.' },
        { number: '2.1.0', date: '2024-11-10', desc: 'AI triage for automatic ticket categorisation.' },
      ],
    },
    {
      name: 'Feature Flags',
      published: true,
      versions: [
        { number: '1.0.0', date: '2023-03-20', desc: 'Boolean flags with per-user targeting.' },
        { number: '1.1.0', date: '2023-09-05', desc: 'Percentage rollouts and cohort-based targeting.' },
        { number: '2.0.0', date: '2024-06-30', desc: 'Multivariate flags with analytics integration.' },
      ],
    },
    {
      name: 'Rate Limiter',
      published: true,
      versions: [
        { number: '1.0.0', date: '2023-05-01', desc: 'Fixed window rate limiting per API key.' },
        { number: '1.1.0', date: '2024-01-10', desc: 'Sliding window algorithm and burst allowance.' },
      ],
    },

    // ── Single version ──
    {
      name: 'Onboarding',
      published: true,
      versions: [
        { number: '1.0.0', date: '2025-01-05', desc: 'Initial release covering KYC, selfie check, and document upload.' },
      ],
    },
    {
      name: 'Webhooks',
      published: true,
      versions: [
        { number: '1.0.0', date: '2024-11-01', desc: 'Initial release with HMAC-SHA256 request signing and exponential backoff.' },
      ],
    },
    {
      name: 'Search',
      published: true,
      versions: [
        { number: '1.0.0', date: '2025-02-15', desc: 'Elasticsearch-backed full-text search with faceted filtering.' },
      ],
    },

    // ── Unpublished ──
    {
      name: 'Security',
      published: false,
      versions: [
        { number: '1.0.0', date: '2024-08-01', desc: 'Internal threat detection pipeline — not yet public.' },
        { number: '2.0.0', date: '2025-01-10', desc: 'CVE feed integration and automated remediation suggestions.' },
      ],
    },
    {
      name: 'Data Pipeline',
      published: false,
      versions: [
        { number: '0.1.0', date: '2025-02-01', desc: 'Alpha: streaming ingestion with schema registry.' },
      ],
    },
  ];

  for (const data of serviceData) {
    const exists = await serviceRepo.findOne({
      where: { name: data.name, organizationId: org.id },
    });
    if (exists) {
      console.log(`Skipping existing service: ${data.name}`);
      continue;
    }

    const service = serviceRepo.create({
      name: data.name,
      published: data.published,
      organizationId: org.id,
    });
    await serviceRepo.save(service);

    for (const v of data.versions) {
      const version = versionRepo.create({
        versionNumber: v.number,
        description: v.desc,
        apiSchema: getSchema(data.name, v.number),
        releasedAt: new Date(v.date),
        serviceId: service.id,
      });
      await versionRepo.save(version);
    }

    console.log(`Created: ${data.name} (${data.versions.length} version${data.versions.length > 1 ? 's' : ''})`);
  }

  await AppDataSource.destroy();
  console.log('\nSeed complete.');
  console.log('─────────────────────────────────────');
  console.log(`Total services: ${serviceData.length} (${serviceData.filter(s => s.published).length} published, ${serviceData.filter(s => !s.published).length} unpublished)`);
  console.log('Account Manager: admin@system.local / changeme123');
  console.log('Org admin:       admin@test.com / 123456');
  console.log('Org dashboard:   http://localhost:3000/acme-corp');
  console.log('─────────────────────────────────────');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
