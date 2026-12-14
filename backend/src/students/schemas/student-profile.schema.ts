import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'studentProfiles', timestamps: true })
export class StudentProfile extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true, index: true })
  userId: Types.ObjectId;

  @Prop({ default: '' })
  bio: string;

  @Prop({ type: [String], default: [] })
  selectedInterests: string[];

  @Prop({ type: [String], default: [] })
  customInterests: string[];

  @Prop({ default: '' })
  selectedCareer: string;

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  knowledgeLevel: KnowledgeLevel;

  @Prop({ default: 0 })
  xpPoints: number;

  @Prop({ default: 1 })
  level: number;

  @Prop({ default: 0 })
  streakDays: number;

  @Prop({ default: 0 })
  learningMinutes: number;

  @Prop({ default: true })
  participateInSkillBattle: boolean;

  @Prop({ default: true })
  publicPortfolioEnabled: boolean;

  @Prop({ default: false })
  isMinorMode: boolean;

  @Prop({
    type: {
      strongestSkills: { type: [String], default: [] },
      skillsToImprove: { type: [String], default: [] },
      currentLevel: { type: String, default: KnowledgeLevel.BEGINNER },
      recommendedFields: { type: [String], default: [] },
      potentialDirections: { type: [String], default: [] },
      personalizedSuggestions: { type: [String], default: [] },
      disclaimer: { type: String, default: '' },
      updatedAt: { type: Date },
    },
    default: {},
  })
  talentProfile: {
    strongestSkills: string[];
    skillsToImprove: string[];
    currentLevel: string;
    recommendedFields: string[];
    potentialDirections: string[];
    personalizedSuggestions: string[];
    disclaimer: string;
    updatedAt?: Date;
  };
}

export const StudentProfileSchema = SchemaFactory.createForClass(StudentProfile);
StudentProfileSchema.index({ xpPoints: -1 });
