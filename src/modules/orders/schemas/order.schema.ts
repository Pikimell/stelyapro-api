import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'orders' })
export class Order {
  @Prop({ type: String, required: true, unique: true })
  number!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Customer', required: true, index: true })
  customerId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Lead' })
  leadId?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', index: true })
  managerId?: Types.ObjectId;
  @Prop({
    type: String,
    enum: ['new', 'measured', 'approved', 'production', 'installation', 'completed', 'cancelled'],
    default: 'new',
  })
  stage!: string;
  @Prop({ type: String, required: true })
  city!: string;
  @Prop({ type: String, required: true })
  streetAddress!: string;
  @Prop({ type: String })
  apartment?: string;
  @Prop({ type: String })
  accessNotes?: string;
  @Prop({
    type: String,
    enum: ['website', 'phone', 'referral', 'manual', 'other'],
    default: 'manual',
  })
  source!: string;
  @Prop({ type: String })
  notes?: string;
  @Prop({ type: Date })
  completedAt?: Date;
  @Prop({ type: Date })
  cancelledAt?: Date;
  @Prop({ type: Number, min: 0, max: 100000000, default: 0 })
  estimateRevision!: number;
  @Prop({ type: Number, default: 0 }) financialRevision!: number;
  @Prop({ type: Number, default: 0 }) workflowRevision!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index(
  { leadId: 1 },
  { unique: true, partialFilterExpression: { leadId: { $type: 'objectId' } } },
);
OrderSchema.index({ createdAt: -1, _id: -1 });
OrderSchema.index({ stage: 1, createdAt: -1, _id: -1 });
