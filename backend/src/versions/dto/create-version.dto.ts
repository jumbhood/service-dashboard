import { IsString, IsNotEmpty, IsOptional, IsDateString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVersionDto {
  @ApiProperty({ example: '2.0.0' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  versionNumber: string;

  @ApiPropertyOptional({ example: 'Performance improvements and new endpoints' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: { openapi: '3.0.0' } })
  @IsOptional()
  apiSchema?: object;

  @ApiProperty({ example: '2024-06-01T00:00:00.000Z', description: 'Actual release date' })
  @IsDateString()
  releasedAt: string;
}
