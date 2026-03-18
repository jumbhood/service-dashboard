import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({ example: 'currentSecret123', description: 'Your current password' })
  @IsString()
  currentPassword: string;

  @ApiProperty({ example: 'newSecret456', description: 'New password (min. 6 characters)' })
  @IsString()
  @MinLength(6)
  newPassword: string;
}
