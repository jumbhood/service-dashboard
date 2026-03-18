import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ServiceListItemDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Payment Gateway' })
  name: string;

  @ApiProperty({ example: true })
  published: boolean;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  organizationId: string;

  @ApiProperty({ example: '2024-01-15T10:00:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional({ example: 'Performance improvements and new payment methods', nullable: true })
  latestDescription: string | null;

  @ApiProperty({ example: 5 })
  versionCount: number;
}

export class PaginationMetaDto {
  @ApiProperty({ example: 17 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 12 })
  limit: number;

  @ApiProperty({ example: 2 })
  totalPages: number;
}

export class PaginatedServicesDto {
  @ApiProperty({ type: [ServiceListItemDto] })
  data: ServiceListItemDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}

export class ServiceStatsDto {
  @ApiProperty({ example: 17 })
  total: number;

  @ApiProperty({ example: 15 })
  published: number;

  @ApiProperty({ example: 2 })
  unpublished: number;
}
