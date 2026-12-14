import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'lessons', timestamps: true })
export class Lesson extends Document {
  @Prop({ type: Types.ObjectId, ref: 'LearningPath', index: true })
  learningPathId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'LearningModule', index: true })
  moduleId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  userId?: Types.ObjectId;

  @Prop({ required: true })
  subject: string;

  @Prop({ required: true })
  title: string;

  @Prop({ default: 1 })
  order: number;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  difficulty: KnowledgeLevel;

  @Prop({ default: 'uz' })
  language: string;

  @Prop({ type: [String], default: [] })
  objectives: string[];

  @Prop({ default: '' })
  theoreticalExplanation: string;

  @Prop({ type: [String], default: [] })
  practicalExamples: string[];

  @Prop({
    type: [{ language: String, code: String, explanation: String }],
    default: [],
  })
  codeExamples: { language: string; code: string; explanation: string }[];

  @Prop({
    type: [{ prompt: String, hint: String, expectedOutcome: String }],
    default: [],
  })
  interactiveExercises: { prompt: string; hint: string; expectedOutcome: string }[];

  @Prop({ type: [{ question: String, answer: String }], default: [] })
  qaItems: { question: string; answer: string }[];

  @Prop({ default: '' })
  summary: string;

  @Prop({ type: [{ title: String, url: String }], default: [] })
  additionalResources: { title: string; url: string }[];

  @Prop({ default: false })
  isTemplate: boolean;

  @Prop({ default: false })
  isUnlocked: boolean;

  @Prop({ enum: ['ai', 'fallback', 'legacy'], default: 'legacy' })
  generationMode: 'ai' | 'fallback' | 'legacy';

  createdAt?: Date;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);
LessonSchema.index({ learningPathId: 1, order: 1 });
