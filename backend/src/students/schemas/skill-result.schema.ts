import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'skillResults', timestamps: true })
export class SkillResult extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, index: true })
  category: string;

  @Prop({ required: true, min: 0, max: 100 })
  score: number;

  @Prop({ default: 0 })
  xpEarned: number;

  @Prop({ type: [{ date: String, score: Number }], default: [] })
  history: { date: string; score: number }[];
}

export const SkillResultSchema = SchemaFactory.createForClass(SkillResult);
SkillResultSchema.index({ userId: 1, category: 1 }, { unique: true });
