import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'careerCategories', timestamps: true })
export class CareerCategory extends Document {
  @Prop({ required: true, unique: true, trim: true })
  slug: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: [String], default: [] })
  requiredSkills: string[];

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  recommendedLevel: KnowledgeLevel;

  @Prop({ type: [String], default: [] })
  learningRoadmap: string[];

  @Prop({ type: [Object], default: [] })
  learningResources: { title: string; url: string; type: string }[];

  @Prop({ type: [String], default: [] })
  projectIdeas: string[];

  @Prop({ type: [String], default: [] })
  careerOpportunities: string[];

  @Prop({ default: 'Briefcase' })
  icon: string;

  @Prop({ type: [String], default: [] })
  relatedInterests: string[];

  @Prop({ default: true })
  isActive: boolean;
}

export const CareerCategorySchema = SchemaFactory.createForClass(CareerCategory);
