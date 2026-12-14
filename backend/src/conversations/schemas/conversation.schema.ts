import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'conversations', timestamps: true })
export class Conversation extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, default: 'New Conversation' })
  title: string;

  @Prop({ enum: ['chat', 'mentor'], default: 'chat', index: true })
  mode: 'chat' | 'mentor';

  @Prop({ default: 'uz' })
  language: string;

  @Prop({ default: 0 })
  messageCount: number;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ userId: 1, updatedAt: -1 });
