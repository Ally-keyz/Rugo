import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import axios from 'axios';
import { Payment, PaymentDocument } from './payment.schema';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { UsersService } from '../users/users.service';
import { buildResponse } from '../common/i18n.helper';
import { MobileOperator } from './dto/initiate-payment.dto';
import * as dotenv from 'dotenv';
dotenv.config();

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    private whatsappService: WhatsappService,
    private usersService: UsersService,
  ) {}

  /**
   * Resolves the correct Itecpay API key based on the operator.
   * MTN and Airtel use the same endpoint but different keys.
   */
  private resolveApiKey(operator: MobileOperator): string {
    if (operator === 'airtel') {
      const key = process.env.ITECPAY_API_KEY_AIRTEL;
      if (!key) throw new InternalServerErrorException({
        success: false,
        message: {
          en: 'Airtel payment is not configured. Contact support.',
          rw: 'Ubwishyu bwa Airtel ntibushyizweho. Vugana n\'inkunga.',
        },
      });
      return key;
    }
    // Default: MTN
    const key = process.env.ITECPAY_API_KEY_MTN;
    if (!key) throw new InternalServerErrorException({
      success: false,
      message: {
        en: 'MTN payment is not configured. Contact support.',
        rw: 'Ubwishyu bwa MTN ntibushyizweho. Vugana n\'inkunga.',
      },
    });
    return key;
  }

  private async callItecpay(
    amount: number,
    phone: string,
    operator: MobileOperator,
  ): Promise<any> {
    const apiKey = this.resolveApiKey(operator);
    try {
      const response = await axios.post(
        `${process.env.ITECPAY_BASE_URL || 'https://pay.itecpay.rw/api'}/pay`,
        { amount, phone, key: apiKey },
        { timeout: 30000 },
      );
      return response.data;
    } catch (error) {
      throw new InternalServerErrorException({
        success: false,
        message: {
          en: 'Payment gateway error. Please try again later.',
          rw: 'Ikibazo cya serivisi y\'ubwishyu. Ongera ugerageze nyuma.',
        },
      });
    }
  }

  async initiateListingPayment(userId: string, phone: string, operator: MobileOperator) {
    const user = await this.usersService.findById(userId);
    const amount = parseInt(process.env.LISTING_FEE || '1000');

    const existing = await this.paymentModel.findOne({
      userId,
      type: 'listing',
      status: 'success',
      propertyId: null,
    });
    if (existing) {
      return buildResponse(
        true,
        'You already have a paid listing fee ready to use.',
        'Usanzwe wishyuye amafaranga yo gutangaza.',
        existing,
      );
    }

    const payment = new this.paymentModel({
      userId,
      type: 'listing',
      amount,
      phone,
      operator,
      status: 'pending',
    });
    await payment.save();

    const itecResponse = await this.callItecpay(amount, phone, operator);

    if (itecResponse?.status === 'success' || itecResponse?.success === true) {
      payment.status = 'success';
      payment.externalReference = itecResponse?.reference || itecResponse?.transactionId || null;
      payment.itecpayResponse = JSON.stringify(itecResponse);
      await payment.save();

      await this.whatsappService.notifyPaymentSuccess(phone, user.fullName, amount, 'listing');

      return buildResponse(
        true,
        `Listing fee paid successfully via ${operator.toUpperCase()}. You can now create a property listing.`,
        `Amafaranga yo gutangaza yishyuwe neza via ${operator.toUpperCase()}. Ubu urashobora gutangaza inzu.`,
        { payment, itecResponse },
      );
    } else {
      payment.status = 'failed';
      payment.itecpayResponse = JSON.stringify(itecResponse);
      await payment.save();

      throw new BadRequestException({
        success: false,
        message: {
          en: `Payment failed via ${operator.toUpperCase()}. Please ensure your mobile money account has sufficient balance.`,
          rw: `Ubwishyu bwa ${operator.toUpperCase()} bwananiranye. Reba niba konti yawe ifite amafaranga ahagije.`,
        },
      });
    }
  }

  async initiateBookingPayment(
    userId: string,
    propertyId: string,
    phone: string,
    bookingFee: number,
    operator: MobileOperator,
  ) {
    const user = await this.usersService.findById(userId);

    const existing = await this.paymentModel.findOne({
      userId,
      propertyId,
      type: 'booking',
      status: 'success',
    });
    if (existing) {
      return buildResponse(
        true,
        'You have already paid the booking fee for this property.',
        'Wasanzwe wishyuye amafaranga yo kwegura iyi nzu.',
        existing,
      );
    }

    const payment = new this.paymentModel({
      userId,
      propertyId,
      type: 'booking',
      amount: bookingFee,
      phone,
      operator,
      status: 'pending',
    });
    await payment.save();

    const itecResponse = await this.callItecpay(bookingFee, phone, operator);

    if (itecResponse?.status === 'success' || itecResponse?.success === true) {
      payment.status = 'success';
      payment.externalReference = itecResponse?.reference || itecResponse?.transactionId || null;
      payment.itecpayResponse = JSON.stringify(itecResponse);
      await payment.save();

      await this.whatsappService.notifyPaymentSuccess(phone, user.fullName, bookingFee, 'booking');

      return buildResponse(
        true,
        'Booking payment successful.',
        'Ubwishyu bwo kwegura bwakozwe neza.',
        { payment, itecResponse },
      );
    } else {
      payment.status = 'failed';
      payment.itecpayResponse = JSON.stringify(itecResponse);
      await payment.save();

      throw new BadRequestException({
        success: false,
        message: {
          en: `Booking payment failed via ${operator.toUpperCase()}. Please try again.`,
          rw: `Ubwishyu bwo kwegura bwa ${operator.toUpperCase()} bwananiranye. Ongera ugerageze.`,
        },
      });
    }
  }

  async hasValidListingPayment(userId: string): Promise<boolean> {
    const payment = await this.paymentModel.findOne({
      userId, type: 'listing', status: 'success', propertyId: null,
    });
    return !!payment;
  }

  async hasValidBookingPayment(userId: string, propertyId: string): Promise<boolean> {
    const payment = await this.paymentModel.findOne({
      userId, propertyId, type: 'booking', status: 'success',
    });
    return !!payment;
  }

  async markListingPaymentUsed(userId: string, propertyId: string): Promise<void> {
    await this.paymentModel.findOneAndUpdate(
      { userId, type: 'listing', status: 'success', propertyId: null },
      { propertyId },
    );
  }

  async getMyPayments(userId: string) {
    const payments = await this.paymentModel
      .find({ userId })
      .populate('propertyId', 'title type price')
      .sort({ createdAt: -1 });
    return buildResponse(true, 'Payments retrieved.', 'Ubwishyu bwabonetse.', payments);
  }

  async getAllPayments() {
    const payments = await this.paymentModel
      .find()
      .populate('userId', 'fullName phone')
      .populate('propertyId', 'title')
      .sort({ createdAt: -1 });
    return buildResponse(true, 'All payments retrieved.', 'Ubwishyu bwose bwabonetse.', payments);
  }
}