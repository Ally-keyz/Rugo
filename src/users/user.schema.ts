import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, unique: true, trim: true })
  phone: string;

  @Prop({ required: true })
  password: string;

  @Prop({ enum: ['user', 'seller', 'admin'], default: 'user' })
  role: string;

  @Prop({ default: null })
  profilePicture: string;

  @Prop({ enum: ['en', 'rw'], default: 'en' })
  preferredLanguage: string;

  @Prop({ default: false })
  isVerifiedSeller: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Remove password from JSON output by default
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};
