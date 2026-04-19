import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import {
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiParam,
} from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Bookings')
@ApiBearerAuth('JWT-auth')
@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({
    summary: 'Book a property',
    description:
      'Books a property and initiates the booking fee payment via Itecpay in one call. ' +
      'On success:\n' +
      '- Booking record is created\n' +
      '- Seller contact (phone) is returned in the response\n' +
      '- WhatsApp notification sent to both buyer and seller\n\n' +
      'You cannot book your own property.',
  })
  @ApiBody({ type: CreateBookingDto })
  @ApiResponse({
    status: 201,
    description: 'Booking confirmed with seller contact details',
    schema: {
      example: {
        success: true,
        message: { en: 'Booking confirmed! Seller contact details are now unlocked.', rw: 'Kwegura kwemejwe!' },
        data: {
          booking: { _id: '...', propertyId: '...', userId: '...', bookingFee: 2000, paymentStatus: 'paid' },
          sellerContact: { fullName: 'Alice Uwimana', phone: '0722123456' },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Payment failed, property unavailable, or booking your own property' })
  createBooking(@CurrentUser() user: any, @Body() dto: CreateBookingDto) {
    return this.bookingsService.createBooking(user._id.toString(), dto.propertyId, dto.phone, dto.operator);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my bookings', description: 'Returns all properties booked by the authenticated user, including seller contact.' })
  @ApiResponse({ status: 200, description: 'List of bookings with property and seller details' })
  getMyBookings(@CurrentUser() user: any) {
    return this.bookingsService.getMyBookings(user._id.toString());
  }

  @Get('property/:id')
  @Roles('seller', 'admin')
  @ApiOperation({ summary: 'Get bookings for a property (seller/admin)', description: 'Returns all users who booked a specific property. Only the property owner or admin can access this.' })
  @ApiParam({ name: 'id', description: 'Property MongoDB ObjectId' })
  @ApiResponse({ status: 200, description: 'List of bookings with buyer details' })
  @ApiResponse({ status: 403, description: 'Not your property' })
  getPropertyBookings(@Param('id') id: string, @CurrentUser() user: any) {
    return this.bookingsService.getPropertyBookings(id, user._id.toString());
  }

  @Get('all')
  @Roles('admin')
  @ApiOperation({ summary: '[Admin] Get all platform bookings' })
  @ApiResponse({ status: 200, description: 'All bookings across the platform' })
  getAllBookings() {
    return this.bookingsService.getAllBookings();
  }
}