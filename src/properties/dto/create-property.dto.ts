import { IsString, IsEnum, IsNumber, IsPositive, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePropertyDto {
  @ApiProperty({ example: '3 Bedroom House in Kacyiru', description: 'Property title' })
  @IsString()
  title: string;

  @ApiProperty({
    example: 'Modern house near Kigali Convention Center with garden and parking.',
    description: 'Full property description',
  })
  @IsString()
  description: string;

  @ApiProperty({ example: 'rent', enum: ['rent', 'sale'], description: 'Listing type' })
  @IsEnum(['rent', 'sale'])
  type: string;

  @ApiProperty({ example: 350000, description: 'Price in RWF' })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  price: number;

  @ApiProperty({ example: 30.0588, description: 'GPS longitude coordinate' })
  @Type(() => Number)
  @IsNumber()
  longitude: number;

  @ApiProperty({ example: -1.9441, description: 'GPS latitude coordinate' })
  @Type(() => Number)
  @IsNumber()
  latitude: number;

  @ApiProperty({ example: 'KG 123 St, Kacyiru', description: 'Street address' })
  @IsString()
  address: string;

  @ApiProperty({ example: 'Kigali', description: 'Province / Region' })
  @IsString()
  region: string;

  @ApiProperty({ example: 'Gasabo', description: 'District' })
  @IsString()
  district: string;

  @ApiProperty({ example: 'Kacyiru', description: 'Sector' })
  @IsString()
  sector: string;

  @ApiPropertyOptional({ example: 2000, description: 'Booking fee in RWF (default: 2000)' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  bookingFee?: number;
}
