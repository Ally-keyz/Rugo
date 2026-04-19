import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    example: '0788123456',
    description: 'Your phone number or email address',
  })
  @IsString()
  identifier: string;

  @ApiProperty({ example: 'SecurePass123!', description: 'Your password' })
  @IsString()
  password: string;
}
