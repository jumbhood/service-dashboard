import { IsString, IsOptional, IsDateString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateVersionDto {
  @ApiPropertyOptional({ example: '2.0.1', description: 'New version number' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  versionNumber?: string;

  @ApiPropertyOptional({ example: 'Hotfix for payment timeout issue', description: 'Release notes or changelog' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: { openapi: '3.0.0', info: { title: 'Payment Gateway', version: '2.0.1' } },
    description: 'Updated OpenAPI 3.0 schema object',
  })
  @IsOptional()
  apiSchema?: object;

  @ApiPropertyOptional({ example: '2024-06-15T00:00:00.000Z', description: 'Corrected release date (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  releasedAt?: string;
}
