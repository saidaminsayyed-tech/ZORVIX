import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'adminLogs', timestamps: true })
export class AdminLog extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  adminId: Types.ObjectId;

  @Prop({ required: true, index: true })
  action: string;

  @Prop({ required: true })
  targetType: string;

  @Prop({ default: '' })
  targetId: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, any>;
}

export const AdminLogSchema = SchemaFactory.createForClass(AdminLog);
AdminLogSchema.index({ createdAt: -1 });
