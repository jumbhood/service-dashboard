import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from '../entities/organization.entity';
import { OrgAccessService } from './org-access.service';

@Module({
  imports: [TypeOrmModule.forFeature([Organization])],
  providers: [OrgAccessService],
  exports: [OrgAccessService],
})
export class CommonModule {}
