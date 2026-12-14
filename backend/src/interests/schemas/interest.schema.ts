import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'interests', timestamps: true })
export class Interest extends Document {
  @Prop({ required: true, unique: true, trim: true })
  slug: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: Object, default: {} })
  translations: Record<string, { name: string; description: string }>;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: 'Sparkles' })
  icon: string;

  @Prop({ default: '' })
  imageUrl: string;

  @Prop({ default: 'from-violet-500 to-indigo-600' })
  gradient: string;

  @Prop({ type: [String], default: [] })
  relatedCareers: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isCustom: boolean;
}

export const InterestSchema = SchemaFactory.createForClass(Interest);
