import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'interviewMessages', timestamps: true })
export class InterviewMessage extends Document {
  @Prop({ type: Types.ObjectId, ref: 'VoiceInterview', required: true, index: true })
  interviewId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ enum: ['ai', 'student'], required: true })
  sender: 'ai' | 'student';

  @Prop({ required: true })
  text: string;

  @Prop({ default: '' })
  audioUrl: string;

  @Prop({ default: '' })
  analysisFeedback: string;

  @Prop({ default: 0 })
  turnScore: number;
}

export const InterviewMessageSchema = SchemaFactory.createForClass(InterviewMessage);
