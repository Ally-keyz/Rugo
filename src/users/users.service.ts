import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async create(data: Partial<User>): Promise<UserDocument> {
    // Check duplicate phone
    const existingPhone = await this.userModel.findOne({ phone: data.phone });
    if (existingPhone) {
      throw new ConflictException({
        success: false,
        message: {
          en: 'This phone number is already registered.',
          rw: 'Inomero ya telefoni ikoreshwa kuri konti indi.',
        },
      });
    }

    // Check duplicate email if provided
    if (data.email) {
      const existingEmail = await this.userModel.findOne({ email: data.email.toLowerCase() });
      if (existingEmail) {
        throw new ConflictException({
          success: false,
          message: {
            en: 'This email address is already registered.',
            rw: 'Aderesi ya imeyili ikoreshwa kuri konti indi.',
          },
        });
      }
    }

    const hashed = await bcrypt.hash(data.password, 12);
    const user = new this.userModel({ ...data, password: hashed });
    return user.save();
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).select('-password');
    if (!user) {
      throw new NotFoundException({
        success: false,
        message: {
          en: 'User not found.',
          rw: 'Umukoreshwa ntabwo yabonetse.',
        },
      });
    }
    return user;
  }

  async findByPhone(phone: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ phone });
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() });
  }

  async findByPhoneOrEmail(identifier: string): Promise<UserDocument | null> {
    return this.userModel.findOne({
      $or: [{ phone: identifier }, { email: identifier.toLowerCase() }],
    });
  }

  async updateById(id: string, updates: Partial<User>): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(id, updates, { new: true }).select('-password');
    if (!user) {
      throw new NotFoundException({
        success: false,
        message: { en: 'User not found.', rw: 'Umukoreshwa ntabwo yabonetse.' },
      });
    }
    return user;
  }

  async promoteToSeller(userId: string): Promise<UserDocument> {
    return this.userModel.findByIdAndUpdate(
      userId,
      { role: 'seller', isVerifiedSeller: true },
      { new: true },
    ).select('-password');
  }

  async getAllSellers(): Promise<UserDocument[]> {
    return this.userModel.find({ role: 'seller' }).select('-password');
  }
}
