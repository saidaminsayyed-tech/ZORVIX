import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ChallengeCategory, KnowledgeLevel } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'challenges', timestamps: true })
export class Challenge extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: String, enum: Object.values(ChallengeCategory), required: true, index: true })
  category: ChallengeCategory;

  @Prop({ enum: ['daily', 'weekly'], default: 'daily', index: true })
  frequency: 'daily' | 'weekly';

  @Prop({ type: String, enum: Object.values(KnowledgeLevel), default: KnowledgeLevel.BEGINNER })
  difficulty: KnowledgeLevel;

  @Prop({ default: 50 })
  xpReward: number;

  @Prop({ default: '' })
  starterPrompt: string;

  @Prop({ default: '' })
  badgeName: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  expiresAt?: Date;
}

export const ChallengeSchema = SchemaFactory.createForClass(Challenge);
