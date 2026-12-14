import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'careerRecommendations', timestamps: true })
export class CareerRecommendation extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  careerSlug: string;

  @Prop({ required: true })
  careerTitle: string;

  @Prop({ required: true, min: 0, max: 100 })
  matchScore: number;

  @Prop({ required: true })
  rationale: string;

  @Prop({ type: [String], default: [] })
  nextSteps: string[];

  @Prop({ default: 'Exploratory suggestion — not a definitive career decision.' })
  exploratoryNote: string;
}

export const CareerRecommendationSchema = SchemaFactory.createForClass(CareerRecommendation);
CareerRecommendationSchema.index({ userId: 1, matchScore: -1 });
