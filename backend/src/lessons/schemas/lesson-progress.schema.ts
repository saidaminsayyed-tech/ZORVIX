import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'lessonProgress', timestamps: true })
export class LessonProgress extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lesson', required: true, index: true })
  lessonId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'LearningPath', index: true })
  learningPathId?: Types.ObjectId;

  @Prop({ enum: ['not_started', 'in_progress', 'completed'], default: 'not_started' })
  status: 'not_started' | 'in_progress' | 'completed';

  @Prop({ default: 0 })
  timeSpentMinutes: number;

  @Prop({ type: [String], default: [] })
  completedExercises: string[];

  @Prop()
  completedAt?: Date;
}

export const LessonProgressSchema = SchemaFactory.createForClass(LessonProgress);
LessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });
