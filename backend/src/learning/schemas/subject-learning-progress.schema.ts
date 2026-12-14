import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

export const LEARNING_SUBJECTS = ['English', 'Mathematics'] as const;
export type LearningSubject = (typeof LEARNING_SUBJECTS)[number];
export type PlacementStatus = 'not_started' | 'in_progress' | 'completed';

@Schema({ _id: false })
export class PlacementQuestion {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  difficulty: KnowledgeLevel;

  @Prop({ required: true })
  topic: string;

  @Prop({ required: true })
  prompt: string;

  @Prop({ type: [String], default: [] })
  options: string[];

  @Prop({ required: true })
  correctAnswer: string;

  @Prop({ required: true })
  explanation: string;
}

@Schema({ _id: false })
export class PlacementAnswer {
  @Prop({ required: true })
  questionId: string;

  @Prop({ default: '' })
  answer: string;

  @Prop({ required: true })
  isCorrect: boolean;

  @Prop({ required: true })
  difficulty: KnowledgeLevel;

  @Prop({ required: true })
  topic: string;
}

@Schema({ collection: 'subjectLearningProgress', timestamps: true })
export class SubjectLearningProgress extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, enum: LEARNING_SUBJECTS })
  subject: LearningSubject;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  level: KnowledgeLevel;

  @Prop({ enum: ['not_started', 'in_progress', 'completed'], default: 'not_started' })
  placementStatus: PlacementStatus;

  @Prop({ type: [PlacementQuestion], default: [] })
  placementQuestions: PlacementQuestion[];

  @Prop({ type: [PlacementAnswer], default: [] })
  placementAnswers: PlacementAnswer[];

  @Prop({ default: 0 })
  placementIndex: number;

  @Prop({ default: 0 })
  adaptiveDifficulty: number;

  @Prop({ default: '' })
  currentQuestionId: string;

  @Prop({ type: [String], default: [] })
  strengths: string[];

  @Prop({ type: [String], default: [] })
  weakTopics: string[];

  @Prop({ default: '' })
  assessmentSummary: string;

  @Prop()
  placementCompletedAt?: Date;
}

export const SubjectLearningProgressSchema = SchemaFactory.createForClass(SubjectLearningProgress);
SubjectLearningProgressSchema.index({ userId: 1, subject: 1 }, { unique: true });
