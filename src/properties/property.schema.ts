import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PropertyDocument = Property & Document;

@Schema({ timestamps: true })
export class Property {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  sellerId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ enum: ['rent', 'sale'], required: true })
  type: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ default: 'RWF' })
  currency: string;

  @Prop({ type: [String], validate: {
    validator: (arr: string[]) => arr.length >= 7,
    message: 'A minimum of 7 property images is required.',
  }})
  images: string[];

  @Prop({
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  })
  location: {
    type: string;
    coordinates: number[];
  };

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({ required: true, trim: true })
  region: string;

  @Prop({ required: true, trim: true })
  district: string;

  @Prop({ required: true, trim: true })
  sector: string;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ default: 0 })
  bookingFee: number;
}

export const PropertySchema = SchemaFactory.createForClass(Property);

// 2dsphere geospatial index for location queries
PropertySchema.index({ location: '2dsphere' });
PropertySchema.index({ price: 1 });
PropertySchema.index({ type: 1 });
PropertySchema.index({ isAvailable: 1 });
PropertySchema.index({ sellerId: 1 });
