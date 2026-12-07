import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'production_jobs' })
export class ProductionJob {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'RoomMeasurement', required: true, index: true })
  roomMeasurementId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Material', required: true, index: true })
  materialId!: Types.ObjectId;
  @Prop({
    type: String,
    enum: ['queued', 'cutting', 'welding', 'ready', 'cancelled'],
    default: 'queued',
  })
  status!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', index: true })
  assignedTo?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  plannedAreaM2!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128 })
  actualAreaM2?: Types.Decimal128;
  @Prop({ type: Date })
  startedAt?: Date;
  @Prop({ type: Date })
  completedAt?: Date;
  @Prop({ type: String })
  notes?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const ProductionJobSchema = SchemaFactory.createForClass(ProductionJob);
ProductionJobSchema.index({ orderId: 1, createdAt: -1 });
ProductionJobSchema.index({ createdAt: -1, _id: -1 });
