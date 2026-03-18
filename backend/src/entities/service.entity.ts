import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { ApiProperty, ApiHideProperty } from '@nestjs/swagger';
import { Organization } from './organization.entity';
import { Version } from './version.entity';

@Entity('services')
export class Service {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Payment Gateway' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ example: true, description: 'Whether the service is visible to the public' })
  @Column({ type: 'boolean', default: false })
  published: boolean;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ type: 'uuid' })
  organizationId: string;

  @ApiProperty({ example: 3 })
  @Column({ type: 'int', default: 0 })
  versionCount: number;

  @ApiProperty({ example: 'Handles all payment processing flows.', nullable: true })
  @Column({ type: 'text', nullable: true })
  latestDescription: string | null;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @ApiHideProperty()
  @ManyToOne(() => Organization, (org) => org.services, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ApiHideProperty()
  @OneToMany(() => Version, (version) => version.service)
  versions: Version[];
}
