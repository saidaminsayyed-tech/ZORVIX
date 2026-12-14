import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'skillBattles', timestamps: true })
export class SkillBattle extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  skillCategory: string;

  @Prop({ enum: ['daily', 'weekly', 'friend'], default: 'weekly' })
  battleType: 'daily' | 'weekly' | 'friend';

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: [{ userId: Types.ObjectId, score: Number, completedAt: Date }], default: [] })
  participants: { userId: Types.ObjectId; score: number; completedAt?: Date }[];

  @Prop({ default: 100 })
  xpPrize: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  endsAt?: Date;
}

export const SkillBattleSchema = SchemaFactory.createForClass(SkillBattle);
