import {
  Controller, Post, Get, Patch, Delete, Param, Body,
  Query, UploadedFiles, UseInterceptors, BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth,
  ApiConsumes, ApiBody, ApiParam, ApiQuery,
} from '@nestjs/swagger';
import { PropertiesService } from './properties.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { SearchPropertyDto } from './dto/search-property.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { multerOptions } from '../config/multer.config';

@ApiTags('Properties')
@Controller('properties')
export class PropertiesController {
  constructor(private propertiesService: PropertiesService) {}

  @Post()
  @Roles('seller')
  @ApiBearerAuth('JWT-auth')
  @UseInterceptors(FilesInterceptor('images', 20, multerOptions))
  @ApiOperation({
    summary: 'Create a property listing (seller only)',
    description:
      '**Requirements before calling this endpoint:**\n' +
      '1. You must be an approved seller (`role: seller`)\n' +
      '2. You must have paid the 1000 RWF listing fee via `POST /payments/listing`\n' +
      '3. You must upload **at least 7 images**\n\n' +
      'Images are stored on Cloudinary. GPS coordinates power nearby search.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title','description','type','price','longitude','latitude','address','region','district','sector','images'],
      properties: {
        title: { type: 'string', example: '3 Bedroom House in Kacyiru' },
        description: { type: 'string', example: 'Modern house near KCC with parking and garden.' },
        type: { type: 'string', enum: ['rent', 'sale'], example: 'rent' },
        price: { type: 'number', example: 350000 },
        longitude: { type: 'number', example: 30.0588 },
        latitude: { type: 'number', example: -1.9441 },
        address: { type: 'string', example: 'KG 123 St, Kacyiru' },
        region: { type: 'string', example: 'Kigali' },
        district: { type: 'string', example: 'Gasabo' },
        sector: { type: 'string', example: 'Kacyiru' },
        bookingFee: { type: 'number', example: 2000 },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Minimum 7 images (JPEG/PNG/WebP, max 5MB each)',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Property created and listing fee marked as used' })
  @ApiResponse({ status: 400, description: 'Less than 7 images, or listing fee not paid' })
  @ApiResponse({ status: 403, description: 'Not an approved seller' })
  async create(
    @CurrentUser() user: any,
    @Body() dto: CreatePropertyDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files || files.length < 7) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'You must upload at least 7 property images.',
          rw: 'Ugomba kohereza byibuze amafoto 7 y\'inzu.',
        },
      });
    }
    const imageBuffers = files.map((f) => ({ buffer: f.buffer, mimetype: f.mimetype }));
    return this.propertiesService.create(user._id.toString(), dto, imageBuffers);
  }

  @Public()
  @Get('near')
  @ApiOperation({
    summary: 'Search properties (public)',
    description:
      'Search available properties with optional geospatial filtering. ' +
      'If `lat` and `lng` are provided, returns results sorted by distance. ' +
      'Otherwise returns latest listings. Supports price and type filters.',
  })
  @ApiResponse({ status: 200, description: 'Paginated list of properties (seller contact hidden until booking fee paid)' })
  searchNearby(@Query() dto: SearchPropertyDto) {
    return this.propertiesService.searchNearby(dto);
  }

  @Public()
  @Get('geocode')
  @ApiOperation({
    summary: 'Autocomplete address search (OpenStreetMap)',
    description: 'Free geocoding powered by OpenStreetMap Nominatim, filtered to Rwanda.',
  })
  @ApiQuery({ name: 'q', required: true, example: 'Kacyiru Kigali', description: 'Address search query' })
  @ApiResponse({ status: 200, description: 'Array of matching locations with coordinates' })
  geocode(@Query('q') q: string) {
    if (!q) {
      throw new BadRequestException({
        success: false,
        message: { en: 'Query param q is required.', rw: 'Igipimo q kirakenewe.' },
      });
    }
    return this.propertiesService.geocodeAddress(q);
  }

  @Public()
  @Get('reverse-geocode')
  @ApiOperation({
    summary: 'Reverse geocode (coordinates → address)',
    description: 'Converts GPS coordinates to a human-readable address using OpenStreetMap.',
  })
  @ApiQuery({ name: 'lat', required: true, example: '-1.9441', description: 'Latitude' })
  @ApiQuery({ name: 'lng', required: true, example: '30.0588', description: 'Longitude' })
  @ApiResponse({ status: 200, description: 'Address details for given coordinates' })
  reverseGeocode(@Query('lat') lat: string, @Query('lng') lng: string) {
    if (!lat || !lng) {
      throw new BadRequestException({
        success: false,
        message: { en: 'lat and lng are required.', rw: 'lat na lng birakenewe.' },
      });
    }
    return this.propertiesService.reverseGeocode(parseFloat(lat), parseFloat(lng));
  }

  @Get('my')
  @Roles('seller', 'admin')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: "Get seller's own property listings" })
  @ApiResponse({ status: 200, description: 'All listings created by the authenticated seller' })
  getMyProperties(@CurrentUser() user: any) {
    return this.propertiesService.getMySelllerProperties(user._id.toString());
  }

  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get property details',
    description:
      '**Contact visibility rules:**\n' +
      '- Not logged in → seller phone/email hidden\n' +
      '- Logged in, booking fee NOT paid → seller phone/email hidden\n' +
      '- Logged in, booking fee paid → full seller contact revealed',
  })
  @ApiParam({ name: 'id', description: 'Property MongoDB ObjectId' })
  @ApiResponse({ status: 200, description: 'Property details (contact may be hidden)' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  getById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.propertiesService.getById(id, user?._id?.toString());
  }

  @Patch(':id/availability')
  @Roles('seller')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Toggle property availability (seller only)' })
  @ApiParam({ name: 'id', description: 'Property MongoDB ObjectId' })
  @ApiBody({ schema: { properties: { isAvailable: { type: 'boolean', example: false } } } })
  @ApiResponse({ status: 200, description: 'Availability updated' })
  updateAvailability(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body('isAvailable') isAvailable: boolean,
  ) {
    return this.propertiesService.updateAvailability(id, user._id.toString(), isAvailable);
  }

  @Delete(':id')
  @Roles('seller', 'admin')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete a property listing (seller/admin)' })
  @ApiParam({ name: 'id', description: 'Property MongoDB ObjectId' })
  @ApiResponse({ status: 200, description: 'Property deleted' })
  @ApiResponse({ status: 403, description: 'Cannot delete another seller\'s property' })
  deleteProperty(@Param('id') id: string, @CurrentUser() user: any) {
    return this.propertiesService.deleteProperty(id, user._id.toString(), user.role);
  }
}
