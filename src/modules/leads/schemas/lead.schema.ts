import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'leads' })
export class Lead {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Customer', index: true })
  customerId?: Types.ObjectId;
  @Prop({ type: String, required: true })
  contactName!: string;
  @Prop({ type: String, required: true })
  contactPhone!: string;
  @Prop({ type: String })
  roomDescription?: string;
  @Prop({
    type: String,
    enum: ['website', 'phone', 'referral', 'manual', 'other'],
    default: 'manual',
  })
  source!: string;
  @Prop({
    type: String,
    enum: ['new', 'contacted', 'qualified', 'converted', 'lost'],
    default: 'new',
  })
  status!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', index: true })
  assignedTo?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.Mixed })
  calculatorSnapshot?: Record<string, unknown>;
  @Prop({ type: String })
  lostReason?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const LeadSchema = SchemaFactory.createForClass(Lead);
LeadSchema.index({ createdAt: -1, _id: -1 });
LeadSchema.index({ status: 1, createdAt: -1, _id: -1 });
