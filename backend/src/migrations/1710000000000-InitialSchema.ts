import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1710000000000 implements MigrationInterface {
  name = 'InitialSchema1710000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id"         uuid                NOT NULL DEFAULT gen_random_uuid(),
        "name"       character varying(255) NOT NULL,
        "slug"       character varying(100) NOT NULL,
        "createdAt"  TIMESTAMP           NOT NULL DEFAULT now(),
        "updatedAt"  TIMESTAMP           NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_organizations_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_organizations" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "users_role_enum" AS ENUM ('ACCOUNT_MANAGER', 'ADMIN')
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id"             uuid                NOT NULL DEFAULT gen_random_uuid(),
        "email"          character varying(255) NOT NULL,
        "passwordHash"   character varying   NOT NULL,
        "role"           "users_role_enum"   NOT NULL,
        "organizationId" uuid,
        "createdAt"      TIMESTAMP           NOT NULL DEFAULT now(),
        "updatedAt"      TIMESTAMP           NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_organization"
          FOREIGN KEY ("organizationId")
          REFERENCES "organizations"("id")
          ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "services" (
        "id"             uuid                NOT NULL DEFAULT gen_random_uuid(),
        "name"           character varying(255) NOT NULL,
        "published"      boolean             NOT NULL DEFAULT false,
        "organizationId" uuid                NOT NULL,
        "createdAt"      TIMESTAMP           NOT NULL DEFAULT now(),
        "updatedAt"      TIMESTAMP           NOT NULL DEFAULT now(),
        CONSTRAINT "PK_services" PRIMARY KEY ("id"),
        CONSTRAINT "FK_services_organization"
          FOREIGN KEY ("organizationId")
          REFERENCES "organizations"("id")
          ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "versions" (
        "id"            uuid                NOT NULL DEFAULT gen_random_uuid(),
        "serviceId"     uuid                NOT NULL,
        "versionNumber" character varying(100) NOT NULL,
        "description"   text,
        "apiSchema"     jsonb,
        "releasedAt"    TIMESTAMP           NOT NULL,
        "createdAt"     TIMESTAMP           NOT NULL DEFAULT now(),
        "updatedAt"     TIMESTAMP           NOT NULL DEFAULT now(),
        CONSTRAINT "PK_versions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_versions_service"
          FOREIGN KEY ("serviceId")
          REFERENCES "services"("id")
          ON DELETE CASCADE
      )
    `);

    // Index for fast org-scoped service lookups and search
    await queryRunner.query(`
      CREATE INDEX "IDX_services_organizationId" ON "services" ("organizationId")
    `);

    // Index for fast version lookups by service sorted by releasedAt
    await queryRunner.query(`
      CREATE INDEX "IDX_versions_serviceId_releasedAt"
        ON "versions" ("serviceId", "releasedAt" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_versions_serviceId_releasedAt"`);
    await queryRunner.query(`DROP INDEX "IDX_services_organizationId"`);
    await queryRunner.query(`DROP TABLE "versions"`);
    await queryRunner.query(`DROP TABLE "services"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "users_role_enum"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
  }
}
