import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SellerApplication, SellerApplicationDocument } from './seller-application.schema';
import { UsersService } from '../users/users.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { uploadToCloudinary } from '../config/cloudinary.config';
import { buildResponse } from '../common/i18n.helper';

@Injectable()
export class SellersService {
  constructor(
    @InjectModel(SellerApplication.name)
    private applicationModel: Model<SellerApplicationDocument>,
    private usersService: UsersService,
    private whatsappService: WhatsappService,
  ) {}

  async apply(
    userId: string,
    nationalIdNumber: string,
    phone: string,
    imageBuffer: Buffer,
    imageMime: string,
  ) {
    // Check if already applied
    const existing = await this.applicationModel.findOne({ userId });
    if (existing) {
      if (existing.status === 'pending') {
        throw new ConflictException({
          success: false,
          message: {
            en: 'You already have a pending seller application.',
            rw: 'Ufite icyifuzo cy\'umuguzi gifite inganda.',
          },
        });
      }
      if (existing.status === 'approved') {
        throw new ConflictException({
          success: false,
          message: {
            en: 'You are already an approved seller.',
            rw: 'Ukomeje kuba umuguzi wemejwe.',
          },
        });
      }
      // If rejected, allow re-apply by removing old application
      await this.applicationModel.deleteOne({ userId });
    }

    // Validate National ID format
    if (!/^\d{16}$/.test(nationalIdNumber)) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'Invalid Rwanda National ID. Must be exactly 16 digits.',
          rw: 'Indangamuntu y\'u Rwanda si yo. Igomba kuba imibare 16 nzima.',
        },
      });
    }

    // Upload profile picture to Cloudinary
    const pictureUrl = await uploadToCloudinary(imageBuffer, 'seller-applications');

    const application = new this.applicationModel({
      userId,
      nationalIdNumber,
      phone,
      profilePicture: pictureUrl,
      status: 'pending',
    });
    await application.save();

    return buildResponse(
      true,
      'Seller application submitted successfully. An admin will review it shortly.',
      'Icyifuzo cy\'umuguzi cyatanzwe neza. Umuyobozi azareba vuba.',
      application,
    );
  }

  async approve(applicationId: string, adminId: string) {
    const application = await this.applicationModel.findById(applicationId).populate('userId');
    if (!application) {
      throw new NotFoundException({
        success: false,
        message: {
          en: 'Seller application not found.',
          rw: 'Icyifuzo cy\'umuguzi ntikiboneka.',
        },
      });
    }
    if (application.status === 'approved') {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'This application is already approved.',
          rw: 'Iri cyifuzo ryasanzwe remejwe.',
        },
      });
    }

    application.status = 'approved';
    application.reviewedBy = adminId as any;
    application.reviewedAt = new Date();
    await application.save();

    // Promote user to seller
    const user = await this.usersService.promoteToSeller(application.userId.toString());

    // Send WhatsApp notification
    await this.whatsappService.notifySellerApproved(application.phone, user.fullName);

    return buildResponse(
      true,
      'Seller approved successfully.',
      'Umuguzi yemejwe neza.',
      { application, user },
    );
  }

  async reject(applicationId: string, adminId: string) {
    const application = await this.applicationModel.findById(applicationId);
    if (!application) {
      throw new NotFoundException({
        success: false,
        message: {
          en: 'Seller application not found.',
          rw: 'Icyifuzo cy\'umuguzi ntikiboneka.',
        },
      });
    }

    application.status = 'rejected';
    application.reviewedBy = adminId as any;
    application.reviewedAt = new Date();
    await application.save();

    const user = await this.usersService.findById(application.userId.toString());
    await this.whatsappService.notifySellerRejected(application.phone, user.fullName);

    return buildResponse(
      true,
      'Seller application rejected.',
      'Icyifuzo cy\'umuguzi cyanzwe.',
      application,
    );
  }

  async getAllApplications(status?: string) {
    const query = status ? { status } : {};
    const applications = await this.applicationModel
      .find(query)
      .populate('userId', 'fullName email phone role')
      .sort({ createdAt: -1 });
    return buildResponse(true, 'Applications retrieved.', 'Ibicyifuzo bibonetse.', applications);
  }

  async getMyApplication(userId: string) {
    const application = await this.applicationModel.findOne({ userId });
    if (!application) {
      throw new NotFoundException({
        success: false,
        message: {
          en: 'No seller application found for this account.',
          rw: 'Nta cyifuzo cy\'umuguzi gihari kuri konti iyi.',
        },
      });
    }
    return buildResponse(true, 'Application found.', 'Icyifuzo kibonetse.', application);
  }
}
