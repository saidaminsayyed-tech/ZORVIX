import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'assessments', timestamps: true })
export class Assessment extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Lesson', index: true })
  lessonId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  userId?: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  subject: string;

  @Prop({ default: 70 })
  passingScore: number;

  @Prop({ default: 0 })
  questionCount: number;

  @Prop({ default: 'uz' })
  language: string;
}

export const AssessmentSchema = SchemaFactory.createForClass(Assessment);
