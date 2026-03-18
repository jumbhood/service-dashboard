import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { Organization } from './entities/organization.entity';
import { User } from './entities/user.entity';
import { Service } from './entities/service.entity';
import { Version } from './entities/version.entity';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Organization, User, Service, Version],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: false,
});
