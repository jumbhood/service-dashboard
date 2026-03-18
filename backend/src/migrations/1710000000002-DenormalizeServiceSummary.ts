import { MigrationInterface, QueryRunner } from 'typeorm';

export class DenormalizeServiceSummary1710000000002 implements MigrationInterface {
  name = 'DenormalizeServiceSummary1710000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add cached summary columns to services
    await queryRunner.query(`
      ALTER TABLE services
        ADD COLUMN "versionCount" integer NOT NULL DEFAULT 0,
        ADD COLUMN "latestDescription" text
    `);

    // Backfill from existing version data
    await queryRunner.query(`
      UPDATE services s
      SET
        "versionCount" = (
          SELECT COUNT(*) FROM versions WHERE "serviceId" = s.id
        ),
        "latestDescription" = (
          SELECT description FROM versions
          WHERE "serviceId" = s.id
          ORDER BY "releasedAt" DESC
          LIMIT 1
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE services
        DROP COLUMN "versionCount",
        DROP COLUMN "latestDescription"
    `);
  }
}
