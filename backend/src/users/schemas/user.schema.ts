import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { AppLanguage, UserRole } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'users', timestamps: true })
export class User extends Document {
  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  @Prop({ select: false })
  passwordHash?: string;

  @Prop({ unique: true, sparse: true })
  googleId?: string;

  @Prop({ default: '' })
  avatarUrl: string;

  @Prop({ type: String, enum: Object.values(UserRole), default: UserRole.STUDENT, index: true })
  role: UserRole;

  @Prop({ default: true, index: true })
  isActive: boolean;

  @Prop({ default: false })
  isSuspended: boolean;

  @Prop({ type: String, enum: Object.values(AppLanguage), default: AppLanguage.UZ })
  preferredLanguage: AppLanguage;

  @Prop({ select: false })
  refreshTokenHash?: string;

  @Prop({ select: false })
  passwordResetToken?: string;

  @Prop({ select: false })
  passwordResetExpires?: Date;

  @Prop()
  lastLoginAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ createdAt: -1 });
