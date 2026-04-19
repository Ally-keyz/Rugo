import { IsOptional, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SearchPropertyDto {
  @ApiPropertyOptional({ example: -1.9441, description: 'Latitude of your location (for nearby search)' })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  lat?: number;

  @ApiPropertyOptional({ example: 30.0588, description: 'Longitude of your location (for nearby search)' })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  lng?: number;

  @ApiPropertyOptional({ example: 5000, description: 'Search radius in meters (default: 5000, max: 100000)' })
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(100000)
  @IsOptional()
  radius?: number;

  @ApiPropertyOptional({ example: 100000, description: 'Minimum price in RWF' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  minPrice?: number;

  @ApiPropertyOptional({ example: 500000, description: 'Maximum price in RWF' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  maxPrice?: number;

  @ApiPropertyOptional({ example: 'rent', enum: ['rent', 'sale'], description: 'Filter by listing type' })
  @IsEnum(['rent', 'sale'])
  @IsOptional()
  type?: string;

  @ApiPropertyOptional({ example: 1, description: 'Page number (default: 1)' })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ example: 10, description: 'Items per page (default: 10, max: 50)' })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  @IsOptional()
  limit?: number;
}
