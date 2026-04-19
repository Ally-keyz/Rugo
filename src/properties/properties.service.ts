import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Property, PropertyDocument } from './property.schema';
import { PaymentsService } from '../payments/payments.service';
import { uploadToCloudinary } from '../config/cloudinary.config';
import { buildResponse } from '../common/i18n.helper';
import { CreatePropertyDto } from './dto/create-property.dto';
import { SearchPropertyDto } from './dto/search-property.dto';

@Injectable()
export class PropertiesService {
  constructor(
    @InjectModel(Property.name) private propertyModel: Model<PropertyDocument>,
    private paymentsService: PaymentsService,
  ) {}

  async create(
    sellerId: string,
    dto: CreatePropertyDto,
    imageBuffers: { buffer: Buffer; mimetype: string }[],
  ) {
    // Must have at least 7 images
    if (!imageBuffers || imageBuffers.length < 7) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'You must upload at least 7 property images.',
          rw: 'Ugomba kohereza byibuze amafoto 7 y\'inzu.',
        },
      });
    }

    // Check listing fee paid
    const hasPaid = await this.paymentsService.hasValidListingPayment(sellerId);
    if (!hasPaid) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'You must pay the listing fee of 1000 RWF before posting a property.',
          rw: 'Ugomba kwishyura amafaranga yo gutangaza 1000 RWF mbere yo gutangaza inzu.',
        },
      });
    }

    // Upload all images to Cloudinary
    const imageUrls: string[] = [];
    for (const img of imageBuffers) {
      const url = await uploadToCloudinary(img.buffer, 'properties');
      imageUrls.push(url);
    }

    const property = new this.propertyModel({
      sellerId,
      title: dto.title,
      description: dto.description,
      type: dto.type,
      price: dto.price,
      images: imageUrls,
      location: {
        type: 'Point',
        coordinates: [dto.longitude, dto.latitude],
      },
      address: dto.address,
      region: dto.region,
      district: dto.district,
      sector: dto.sector,
      bookingFee: dto.bookingFee || 2000,
    });

    await property.save();

    // Mark listing payment as used (attach propertyId)
    await this.paymentsService.markListingPaymentUsed(sellerId, property._id.toString());

    return buildResponse(
      true,
      'Property listed successfully.',
      'Inzu yatangajwe neza.',
      property,
    );
  }

  async searchNearby(dto: SearchPropertyDto) {
    const page = dto.page || 1;
    const limit = dto.limit || 10;
    const skip = (page - 1) * limit;

    let query: any = { isAvailable: true };
    let sortQuery: any = { createdAt: -1 };

    // Price filter
    if (dto.minPrice !== undefined || dto.maxPrice !== undefined) {
      query.price = {};
      if (dto.minPrice !== undefined) query.price.$gte = dto.minPrice;
      if (dto.maxPrice !== undefined) query.price.$lte = dto.maxPrice;
    }

    // Type filter
    if (dto.type) query.type = dto.type;

    let properties: PropertyDocument[];
    let total: number;

    if (dto.lat !== undefined && dto.lng !== undefined) {
      const radius = dto.radius || 5000; // default 5km

      // Geospatial $near query
      query.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [dto.lng, dto.lat] },
          $maxDistance: radius,
        },
      };

      properties = await this.propertyModel
        .find(query)
        .populate('sellerId', 'fullName')
        .skip(skip)
        .limit(limit)
        .select('-__v');

      total = await this.propertyModel.countDocuments(query);
    } else {
      properties = await this.propertyModel
        .find(query)
        .populate('sellerId', 'fullName')
        .sort(sortQuery)
        .skip(skip)
        .limit(limit)
        .select('-__v');

      total = await this.propertyModel.countDocuments(query);
    }

    return buildResponse(
      true,
      'Properties retrieved successfully.',
      'Inzu zabonetse neza.',
      {
        properties,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      },
    );
  }

  async getById(propertyId: string, requestingUserId?: string) {
    const property = await this.propertyModel
      .findById(propertyId)
      .populate('sellerId', 'fullName phone email profilePicture')
      .select('-__v');

    if (!property) {
      throw new NotFoundException({
        success: false,
        message: {
          en: 'Property not found.',
          rw: 'Inzu ntiboneka.',
        },
      });
    }

    const propertyObj: any = property.toObject();

    // Check if user has paid booking fee
    if (requestingUserId) {
      const hasPaid = await this.paymentsService.hasValidBookingPayment(
        requestingUserId,
        propertyId,
      );

      if (!hasPaid) {
        // Hide seller contact info
        if (propertyObj.sellerId) {
          propertyObj.sellerId = {
            fullName: propertyObj.sellerId.fullName,
            // phone and email hidden
          };
        }
        propertyObj._contactHidden = true;
        propertyObj._contactNote = {
          en: 'Pay the booking fee to unlock seller contact details.',
          rw: 'Ishyura amafaranga yo kwegura kugira ngo ubone amakuru y\'umuguzi.',
        };
      }
    } else {
      // Not logged in — hide contact
      if (propertyObj.sellerId) {
        propertyObj.sellerId = { fullName: propertyObj.sellerId.fullName };
      }
      propertyObj._contactHidden = true;
    }

    return buildResponse(true, 'Property details retrieved.', 'Amakuru y\'inzu yabonetse.', propertyObj);
  }

  async getMySelllerProperties(sellerId: string) {
    const properties = await this.propertyModel
      .find({ sellerId })
      .sort({ createdAt: -1 })
      .select('-__v');
    return buildResponse(true, 'Your properties retrieved.', 'Inzu zawe zabonetse.', properties);
  }

  async updateAvailability(propertyId: string, sellerId: string, isAvailable: boolean) {
    const property = await this.propertyModel.findById(propertyId);
    if (!property) {
      throw new NotFoundException({
        success: false,
        message: { en: 'Property not found.', rw: 'Inzu ntiboneka.' },
      });
    }
    if (property.sellerId.toString() !== sellerId) {
      throw new ForbiddenException({
        success: false,
        message: {
          en: 'You can only update your own properties.',
          rw: 'Urashobora guhindura inzu zawe gusa.',
        },
      });
    }

    property.isAvailable = isAvailable;
    await property.save();

    return buildResponse(
      true,
      `Property marked as ${isAvailable ? 'available' : 'unavailable'}.`,
      `Inzu yerekanwe nk'${isAvailable ? 'ihari' : 'itariho'}.`,
      property,
    );
  }

  async deleteProperty(propertyId: string, sellerId: string, role: string) {
    const property = await this.propertyModel.findById(propertyId);
    if (!property) {
      throw new NotFoundException({
        success: false,
        message: { en: 'Property not found.', rw: 'Inzu ntiboneka.' },
      });
    }
    if (role !== 'admin' && property.sellerId.toString() !== sellerId) {
      throw new ForbiddenException({
        success: false,
        message: {
          en: 'You can only delete your own properties.',
          rw: 'Urashobora gusiba inzu zawe gusa.',
        },
      });
    }
    await this.propertyModel.findByIdAndDelete(propertyId);
    return buildResponse(true, 'Property deleted.', 'Inzu yasibwe.', null);
  }

  async geocodeAddress(query: string) {
    try {
      const axios = require('axios');
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/search`,
        {
          params: { q: query, format: 'json', limit: 5, countrycodes: 'rw' },
          headers: { 'User-Agent': 'RwandaHousingAPI/1.0' },
        },
      );
      return buildResponse(true, 'Location results.', 'Aho ahantu habonetse.', response.data);
    } catch {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'Could not fetch location data.',
          rw: 'Ntibishoboye kubona amakuru y\'aho ahantu.',
        },
      });
    }
  }

  async reverseGeocode(lat: number, lng: number) {
    try {
      const axios = require('axios');
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/reverse`,
        {
          params: { lat, lon: lng, format: 'json' },
          headers: { 'User-Agent': 'RwandaHousingAPI/1.0' },
        },
      );
      return buildResponse(true, 'Address found.', 'Aderesi yabonetse.', response.data);
    } catch {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'Could not reverse geocode location.',
          rw: 'Ntibishoboye kubona aderesi.',
        },
      });
    }
  }
}
