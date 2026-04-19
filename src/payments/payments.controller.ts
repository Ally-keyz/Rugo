import { Controller, Post, Get, Body } from '@nestjs/common';
import {
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody,
} from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { InitiateListingPaymentDto, InitiateBookingPaymentDto } from './dto/initiate-payment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Payments')
@ApiBearerAuth('JWT-auth')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('listing')
  @Roles('seller')
  @ApiOperation({
    summary: 'Pay listing fee — 1000 RWF (seller only)',
    description:
      'Charges 1000 RWF via Itecpay to the provided mobile money number.\n\n' +
      '**Operator routing:**\n' +
      '- `mtn` → uses `ITECPAY_API_KEY_MTN`\n' +
      '- `airtel` → uses `ITECPAY_API_KEY_AIRTEL`\n\n' +
      'On success the seller can create one property listing.',
  })
  @ApiBody({ type: InitiateListingPaymentDto })
  @ApiResponse({ status: 201, description: 'Payment successful via selected operator' })
  @ApiResponse({ status: 400, description: 'Payment failed or insufficient balance' })
  @ApiResponse({ status: 403, description: 'Only approved sellers can pay listing fees' })
  initiateListingPayment(@CurrentUser() user: any, @Body() dto: InitiateListingPaymentDto) {
    return this.paymentsService.initiateListingPayment(
      user._id.toString(),
      dto.phone,
      dto.operator,
    );
  }

  @Post('booking')
  @ApiOperation({
    summary: 'Pay booking fee to unlock seller contact',
    description:
      'Charges the property booking fee via Itecpay.\n\n' +
      '**Operator routing:**\n' +
      '- `mtn` → uses `ITECPAY_API_KEY_MTN`\n' +
      '- `airtel` → uses `ITECPAY_API_KEY_AIRTEL`\n\n' +
      'On success the seller\'s phone is revealed on `GET /properties/:id`.',
  })
  @ApiBody({ type: InitiateBookingPaymentDto })
  @ApiResponse({ status: 201, description: 'Payment successful; seller contact unlocked' })
  @ApiResponse({ status: 400, description: 'Payment failed or already paid' })
  initiateBookingPayment(@CurrentUser() user: any, @Body() dto: InitiateBookingPaymentDto) {
    return this.paymentsService.initiateBookingPayment(
      user._id.toString(),
      dto.propertyId,
      dto.phone,
      2000,
      dto.operator,
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my payment history' })
  @ApiResponse({ status: 200, description: 'All payments for the authenticated user, including operator used' })
  getMyPayments(@CurrentUser() user: any) {
    return this.paymentsService.getMyPayments(user._id.toString());
  }

  @Get('all')
  @Roles('admin')
  @ApiOperation({ summary: '[Admin] Get all platform payments' })
  @ApiResponse({ status: 200, description: 'All payments across all users' })
  getAllPayments() {
    return this.paymentsService.getAllPayments();
  }
}