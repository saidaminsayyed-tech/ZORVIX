import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ProjectCategory } from '../../common/enums/skillmap.enums';

@Schema({ collection: 'projects', timestamps: true })
export class Project extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: String, enum: Object.values(ProjectCategory), default: ProjectCategory.PROGRAMMING })
  category: ProjectCategory;

  @Prop({ type: [String], default: [] })
  technologies: string[];

  @Prop({ type: [String], default: [] })
  demonstratedSkills: string[];

  @Prop({ type: [String], default: [] })
  links: string[];

  @Prop({ type: [String], default: [] })
  screenshots: string[];

  @Prop({ enum: ['draft', 'in_progress', 'completed', 'published'], default: 'in_progress' })
  status: 'draft' | 'in_progress' | 'completed' | 'published';

  @Prop({ default: false, index: true })
  isPublic: boolean;

  @Prop({ unique: true, sparse: true })
  shareSlug?: string;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);
ProjectSchema.index({ userId: 1, createdAt: -1 });
