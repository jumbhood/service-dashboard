import { IsEmail, IsString, MinLength, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../entities/user.entity';

export class CreateOrgUserDto {
  @ApiProperty({ example: 'jane@acme-corp.local' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'securepassword' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ enum: [UserRole.ADMIN], example: UserRole.ADMIN })
  @IsEnum([UserRole.ADMIN], { message: 'role must be ADMIN' })
  role: UserRole.ADMIN;
}
