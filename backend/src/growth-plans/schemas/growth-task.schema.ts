import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'growthTasks', timestamps: true })
export class GrowthTask extends Document {
  @Prop({ type: Types.ObjectId, ref: 'GrowthPlan', required: true, index: true })
  growthPlanId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ enum: ['daily', 'weekly', 'monthly', 'personal'], default: 'daily' })
  horizon: 'daily' | 'weekly' | 'monthly' | 'personal';

  @Prop({ default: false })
  isCompleted: boolean;

  @Prop()
  dueDate?: Date;
}

export const GrowthTaskSchema = SchemaFactory.createForClass(GrowthTask);
