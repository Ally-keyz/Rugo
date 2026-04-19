import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SellerApplicationDocument = SellerApplication & Document;

@Schema({ timestamps: true })
export class SellerApplication {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  nationalIdNumber: string;

  @Prop({ required: true })
  profilePicture: string;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ enum: ['pending', 'approved', 'rejected'], default: 'pending' })
  status: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  reviewedBy: Types.ObjectId;

  @Prop({ default: null })
  reviewedAt: Date;
}

export const SellerApplicationSchema = SchemaFactory.createForClass(SellerApplication);
