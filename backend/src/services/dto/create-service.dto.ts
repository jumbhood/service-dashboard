import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateServiceDto {
  @ApiProperty({ example: 'Locate Us' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;
}
