import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaymentDocument = Payment & Document;

@Schema({ timestamps: true })
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Property', default: null })
  propertyId: Types.ObjectId;

  @Prop({ enum: ['listing', 'booking'], required: true })
  type: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ enum: ['mtn', 'airtel'], required: true })
  operator: string;

  @Prop({ enum: ['pending', 'success', 'failed'], default: 'pending' })
  status: string;

  @Prop({ default: null })
  externalReference: string;

  @Prop({ default: null })
  itecpayResponse: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);