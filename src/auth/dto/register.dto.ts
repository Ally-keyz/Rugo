import { IsString, IsEmail, IsOptional, IsEnum, MinLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Jean Pierre Habimana', description: 'Full name of the user' })
  @IsString()
  fullName: string;

  @ApiPropertyOptional({ example: 'jp@example.com', description: 'Email address (optional)' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    example: '0788123456',
    description: 'Rwanda phone number. Formats: 0788123456 or +250788123456',
  })
  @IsString()
  @Matches(/^(\+250|0)?[0-9]{9}$/, {
    message: 'Phone must be a valid Rwanda phone number (e.g. 0788123456 or +250788123456)',
  })
  phone: string;

  @ApiProperty({ example: 'SecurePass123!', description: 'Password (minimum 8 characters)', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password: string;

  @ApiPropertyOptional({
    example: 'en',
    enum: ['en', 'rw'],
    description: 'Preferred response language: en (English) or rw (Kinyarwanda)',
  })
  @IsEnum(['en', 'rw'])
  @IsOptional()
  preferredLanguage?: string;
}
