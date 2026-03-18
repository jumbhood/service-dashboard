import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional, ApiHideProperty } from '@nestjs/swagger';
import { Service } from './service.entity';

@Entity('versions')
export class Version {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @Column({ type: 'uuid' })
  serviceId: string;

  @ApiProperty({ example: '2.0.0' })
  @Column({ type: 'varchar', length: 100 })
  versionNumber: string;

  @ApiPropertyOptional({ example: 'Performance improvements and new payment methods', nullable: true })
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ApiPropertyOptional({
    example: { openapi: '3.0.0', info: { title: 'Payment Gateway', version: '2.0.0' } },
    nullable: true,
    description: 'OpenAPI 3.0 schema object',
  })
  @Column({ type: 'jsonb', nullable: true })
  apiSchema: object | null;

  @ApiProperty({ example: '2024-06-01T00:00:00.000Z', description: 'Actual release date' })
  @Column({ type: 'timestamp' })
  releasedAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @ApiHideProperty()
  @ManyToOne(() => Service, (service) => service.versions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'serviceId' })
  service: Service;
}
