import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VersionsController } from './versions.controller';
import { VersionsService } from './versions.service';
import { Version } from '../entities/version.entity';
import { Service } from '../entities/service.entity';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [TypeOrmModule.forFeature([Version, Service]), CommonModule],
  controllers: [VersionsController],
  providers: [VersionsService],
})
export class VersionsModule {}
