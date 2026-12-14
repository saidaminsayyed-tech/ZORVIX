import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'learningModules', timestamps: true })
export class LearningModule extends Document {
  @Prop({ type: Types.ObjectId, ref: 'LearningPath', required: true, index: true })
  learningPathId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ required: true })
  order: number;

  @Prop({ default: false })
  isUnlocked: boolean;

  @Prop({ default: false })
  isCompleted: boolean;
}

export const LearningModuleSchema = SchemaFactory.createForClass(LearningModule);
LearningModuleSchema.index({ learningPathId: 1, order: 1 });
