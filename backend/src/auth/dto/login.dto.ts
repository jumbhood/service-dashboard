import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'admin@acme-corp.local' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'changeme123' })
  @IsString()
  @MinLength(6)
  password: string;
}
