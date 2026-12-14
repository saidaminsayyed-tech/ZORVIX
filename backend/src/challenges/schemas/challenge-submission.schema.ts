import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'challengeSubmissions', timestamps: true })
export class ChallengeSubmission extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Challenge', required: true, index: true })
  challengeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  solutionText: string;

  @Prop({ default: 0 })
  score: number;

  @Prop({ default: 0 })
  xpAwarded: number;

  @Prop({ default: '' })
  aiFeedback: string;

  @Prop({ default: true })
  isCompleted: boolean;
}

export const ChallengeSubmissionSchema = SchemaFactory.createForClass(ChallengeSubmission);
ChallengeSubmissionSchema.index({ userId: 1, challengeId: 1 });
