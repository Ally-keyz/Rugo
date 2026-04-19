import { IsString, IsEnum, IsMongoId, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export type MobileOperator = 'mtn' | 'airtel';

export class InitiateListingPaymentDto {
  @ApiProperty({
    example: '0788123456',
    description:
      'Mobile money phone number to charge the 1000 RWF listing fee. ' +
      'MTN numbers start with 078/079, Airtel with 073/072.',
  })
  @IsString()
  @Matches(/^(\+250|0)?[0-9]{9}$/, { message: 'Phone must be a valid Rwanda mobile number' })
  phone: string;

  @ApiProperty({
    example: 'mtn',
    enum: ['mtn', 'airtel'],
    description: 'Mobile money operator. Must match the phone number network.',
  })
  @IsEnum(['mtn', 'airtel'], { message: 'operator must be either mtn or airtel' })
  operator: MobileOperator;
}

export class InitiateBookingPaymentDto {
  @ApiProperty({
    example: '64f1a2b3c4d5e6f7a8b9c0d1',
    description: 'MongoDB ObjectId of the property to book',
  })
  @IsMongoId()
  propertyId: string;

  @ApiProperty({
    example: '0788123456',
    description: 'Mobile money phone number to charge the booking fee',
  })
  @IsString()
  @Matches(/^(\+250|0)?[0-9]{9}$/, { message: 'Phone must be a valid Rwanda mobile number' })
  phone: string;

  @ApiProperty({
    example: 'mtn',
    enum: ['mtn', 'airtel'],
    description: 'Mobile money operator. Must match the phone number network.',
  })
  @IsEnum(['mtn', 'airtel'], { message: 'operator must be either mtn or airtel' })
  operator: MobileOperator;
}