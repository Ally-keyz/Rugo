import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Booking, BookingDocument } from './booking.schema';
import { PaymentsService } from '../payments/payments.service';
import { PropertiesService } from '../properties/properties.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { UsersService } from '../users/users.service';
import { buildResponse } from '../common/i18n.helper';
import { InjectModel as InjectPropertyModel } from '@nestjs/mongoose';
import { Property, PropertyDocument } from '../properties/property.schema';

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Property.name) private propertyModel: Model<PropertyDocument>,
    private paymentsService: PaymentsService,
    private whatsappService: WhatsappService,
    private usersService: UsersService,
  ) {}

  async createBooking(userId: string, propertyId: string, phone: string, operator: 'mtn' | 'airtel') {
    // Find property
    const property = await this.propertyModel
      .findById(propertyId)
      .populate('sellerId', 'fullName phone');

    if (!property) {
      throw new NotFoundException({
        success: false,
        message: { en: 'Property not found.', rw: 'Inzu ntiboneka.' },
      });
    }

    if (!property.isAvailable) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'This property is no longer available.',
          rw: 'Iyi nzu ntikiriho.',
        },
      });
    }

    // Prevent booking own property
    if (property.sellerId.toString() === userId) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'You cannot book your own property.',
          rw: 'Ntushobora kwegura inzu yawe.',
        },
      });
    }

    // Check if already booked by this user
    const existing = await this.bookingModel.findOne({ userId, propertyId });
    if (existing && existing.paymentStatus === 'paid') {
      return buildResponse(
        true,
        'You have already booked this property.',
        'Wasanzwe weguriye iyi nzu.',
        existing,
      );
    }

    const bookingFee = property.bookingFee || 2000;

    // Initiate payment via PaymentsService
    const paymentResult = await this.paymentsService.initiateBookingPayment(
      userId,
      propertyId,
      phone,
      bookingFee,
      operator,
    );

    // Create or update booking record
    let booking = await this.bookingModel.findOne({ userId, propertyId });
    if (!booking) {
      booking = new this.bookingModel({ userId, propertyId, bookingFee, paymentStatus: 'pending' });
    }
    booking.paymentStatus = 'paid';
    booking.bookingFee = bookingFee;
    await booking.save();

    // Notify buyer
    const buyer = await this.usersService.findById(userId);
    const seller = property.sellerId as any;

    await this.whatsappService.notifyBookingConfirmed(
      phone,
      buyer.fullName,
      property.title,
      seller.phone,
    );

    // Notify seller
    await this.whatsappService.notifySellerNewBooking(
      seller.phone,
      seller.fullName,
      property.title,
      buyer.fullName,
      phone,
    );

    return buildResponse(
      true,
      'Booking confirmed! Seller contact details are now unlocked.',
      'Kwegura kwemejwe! Amakuru y\'umuguzi arabonetse.',
      {
        booking,
        sellerContact: {
          fullName: seller.fullName,
          phone: seller.phone,
        },
      },
    );
  }

  async getMyBookings(userId: string) {
    const bookings = await this.bookingModel
      .find({ userId })
      .populate({
        path: 'propertyId',
        select: 'title type price images address district',
        populate: { path: 'sellerId', select: 'fullName phone' },
      })
      .sort({ createdAt: -1 });

    return buildResponse(true, 'Your bookings retrieved.', 'Aho kwegura kwawe kubonetse.', bookings);
  }

  async getPropertyBookings(propertyId: string, sellerId: string) {
    const property = await this.propertyModel.findById(propertyId);
    if (!property) {
      throw new NotFoundException({
        success: false,
        message: { en: 'Property not found.', rw: 'Inzu ntiboneka.' },
      });
    }
    if (property.sellerId.toString() !== sellerId) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'You can only view bookings for your own properties.',
          rw: 'Urashobora kureba kwegura kw\'inzu zawe gusa.',
        },
      });
    }

    const bookings = await this.bookingModel
      .find({ propertyId })
      .populate('userId', 'fullName phone email')
      .sort({ createdAt: -1 });

    return buildResponse(true, 'Property bookings retrieved.', 'Kwegura kw\'inzu kubonetse.', bookings);
  }

  async getAllBookings() {
    const bookings = await this.bookingModel
      .find()
      .populate('userId', 'fullName phone')
      .populate('propertyId', 'title district type')
      .sort({ createdAt: -1 });
    return buildResponse(true, 'All bookings retrieved.', 'Kwegura kwose kubonetse.', bookings);
  }
}