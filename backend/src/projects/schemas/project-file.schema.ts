import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'projectFiles', timestamps: true })
export class ProjectFile extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  filename: string;

  @Prop({ required: true })
  url: string;

  @Prop({ required: true })
  publicId: string;

  @Prop({ enum: ['image', 'video', 'document'], default: 'document' })
  fileType: 'image' | 'video' | 'document';

  @Prop({ default: 0 })
  bytes: number;

  @Prop({ default: false })
  isMock: boolean;
}

export const ProjectFileSchema = SchemaFactory.createForClass(ProjectFile);
