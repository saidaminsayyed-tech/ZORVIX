import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'growthPlans', timestamps: true })
export class GrowthPlan extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ default: '' })
  focusArea: string;

  @Prop({ type: [String], default: [] })
  dailyGoals: string[];

  @Prop({ type: [String], default: [] })
  weeklyGoals: string[];

  @Prop({ type: [String], default: [] })
  monthlyTargets: string[];

  @Prop({ type: [String], default: [] })
  projectRecommendations: string[];

  @Prop({ type: [String], default: [] })
  milestones: string[];

  @Prop({ default: true })
  isActive: boolean;
}

export const GrowthPlanSchema = SchemaFactory.createForClass(GrowthPlan);
