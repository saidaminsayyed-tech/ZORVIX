import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'projectReviews', timestamps: true })
export class ProjectReview extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Project', required: true, index: true })
  projectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  qualityScore: number;

  @Prop({ required: true })
  qualityFeedback: string;

  @Prop({ type: [String], default: [] })
  skillsDemonstrated: string[];

  @Prop({ type: [String], default: [] })
  possibleImprovements: string[];

  @Prop({ type: [String], default: [] })
  missingFeatures: string[];

  @Prop({ type: [String], default: [] })
  recommendedNextSteps: string[];

  @Prop({ type: [String], default: [] })
  advancedProjectSuggestions: string[];
}

export const ProjectReviewSchema = SchemaFactory.createForClass(ProjectReview);
