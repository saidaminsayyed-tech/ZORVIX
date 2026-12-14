import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'learningPaths', timestamps: true })
export class LearningPath extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  subject: string;

  @Prop({ required: true })
  learningGoal: string;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  initialLevel: KnowledgeLevel;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  currentLevel: KnowledgeLevel;

  @Prop({ default: 'uz' })
  language: string;

  @Prop({ default: 0 })
  progressPercent: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: '' })
  aiEvaluationSummary: string;
}

export const LearningPathSchema = SchemaFactory.createForClass(LearningPath);
LearningPathSchema.index({ userId: 1, isActive: 1 });
