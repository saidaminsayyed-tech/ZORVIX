import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'questions', timestamps: true })
export class Question extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true, index: true })
  assessmentId: Types.ObjectId;

  @Prop({
    enum: ['multiple_choice', 'true_false', 'code_output', 'error_identification', 'practical'],
    default: 'multiple_choice',
  })
  type: 'multiple_choice' | 'true_false' | 'code_output' | 'error_identification' | 'practical';

  @Prop({ required: true })
  prompt: string;

  @Prop({ default: '' })
  codeSnippet: string;

  @Prop({ type: [String], default: [] })
  options: string[];

  @Prop({ required: true })
  correctAnswer: string;

  @Prop({ required: true })
  explanation: string;

  @Prop({ default: '' })
  topicTag: string;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
