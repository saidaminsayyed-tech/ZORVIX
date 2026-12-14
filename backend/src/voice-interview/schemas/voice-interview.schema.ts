import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'voiceInterviews', timestamps: true })
export class VoiceInterview extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  subject: string;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  difficulty: KnowledgeLevel;

  @Prop({ default: 'uz' })
  language: string;

  @Prop({ enum: ['active', 'paused', 'completed'], default: 'active', index: true })
  status: 'active' | 'paused' | 'completed';

  @Prop({ default: 0 })
  questionCount: number;

  @Prop({
    type: {
      overallScore: { type: Number, default: 0 },
      correctAnswers: { type: Number, default: 0 },
      incompleteAnswers: { type: Number, default: 0 },
      strongSkills: { type: [String], default: [] },
      weakTopics: { type: [String], default: [] },
      improvementRecommendations: { type: [String], default: [] },
      previousComparison: { type: String, default: '' },
      recommendedNextLevel: { type: String, default: KnowledgeLevel.INTERMEDIATE },
      criteriaBreakdown: {
        type: {
          correctness: Number,
          understanding: Number,
          relevance: Number,
          clarity: Number,
          vocabulary: Number,
        },
        default: {},
      },
    },
    default: null,
  })
  report?: {
    overallScore: number;
    correctAnswers: number;
    incompleteAnswers: number;
    strongSkills: string[];
    weakTopics: string[];
    improvementRecommendations: string[];
    previousComparison: string;
    recommendedNextLevel: string;
    criteriaBreakdown?: {
      correctness: number;
      understanding: number;
      relevance: number;
      clarity: number;
      vocabulary: number;
    };
  } | null;

  @Prop({ default: false })
  audioDeleted: boolean;
}

export const VoiceInterviewSchema = SchemaFactory.createForClass(VoiceInterview);
VoiceInterviewSchema.index({ userId: 1, createdAt: -1 });
