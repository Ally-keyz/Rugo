import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ApplySellerDto {
  @ApiProperty({
    example: '1199880012345678',
    description: 'Rwanda National ID number — must be exactly 16 digits',
  })
  @IsString()
  @Matches(/^\d{16}$/, { message: 'Rwanda National ID must be exactly 16 digits' })
  nationalIdNumber: string;

  @ApiProperty({
    example: '0788123456',
    description: 'Contact phone number for the seller application',
  })
  @IsString()
  @Matches(/^(\+250|0)?[0-9]{9}$/, { message: 'Phone must be a valid Rwanda phone number' })
  phone: string;
}
