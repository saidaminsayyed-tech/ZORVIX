import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'assessmentAttempts', timestamps: true })
export class AssessmentAttempt extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true, index: true })
  assessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lesson', index: true })
  lessonId?: Types.ObjectId;

  @Prop({ required: true })
  scorePercent: number;

  @Prop({ required: true })
  correctCount: number;

  @Prop({ required: true })
  totalQuestions: number;

  @Prop({ enum: ['good', 'average', 'low'], required: true })
  tier: 'good' | 'average' | 'low';

  @Prop({ type: [String], default: [] })
  weakTopics: string[];

  @Prop({ type: Object, default: {} })
  answers: Record<string, string>;

  @Prop({
    type: [
      {
        questionId: String,
        prompt: String,
        userAnswer: String,
        correctAnswer: String,
        isCorrect: Boolean,
        explanation: String,
        topicTag: String,
      },
    ],
    default: [],
  })
  detailedResults: {
    questionId: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
    topicTag: string;
  }[];

  @Prop({ default: '' })
  recommendation: string;
}

export const AssessmentAttemptSchema = SchemaFactory.createForClass(AssessmentAttempt);
AssessmentAttemptSchema.index({ userId: 1, createdAt: -1 });
