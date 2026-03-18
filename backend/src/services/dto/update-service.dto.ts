import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateServiceDto {
  @ApiProperty({ example: 'Locate Us v2' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;
}
