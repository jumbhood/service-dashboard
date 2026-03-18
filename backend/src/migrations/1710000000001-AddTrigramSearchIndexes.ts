import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTrigramSearchIndexes1710000000001 implements MigrationInterface {
  name = 'AddTrigramSearchIndexes1710000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable the pg_trgm extension (safe to run even if already enabled)
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    // GIN trigram index on services.name — speeds up ILIKE '%term%' queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_services_name_trgm"
        ON services USING gin(name gin_trgm_ops)
    `);

    // GIN trigram index on versions.description — speeds up description search in findAll
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_versions_description_trgm"
        ON versions USING gin(description gin_trgm_ops)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_versions_description_trgm"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_services_name_trgm"`);
    // Note: not dropping pg_trgm extension as other indexes may depend on it
  }
}
