import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'work_logs' })
export class WorkLog {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Appointment', index: true })
  appointmentId?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Service', required: true, index: true })
  serviceId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  quantity!: Types.Decimal128;
  @Prop({ type: Date, required: true })
  performedAt!: Date;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  rateSnapshot!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  amount!: Types.Decimal128;
  createdAt!: Date;
  updatedAt!: Date;
}
export const WorkLogSchema = SchemaFactory.createForClass(WorkLog);
WorkLogSchema.index({ createdAt: -1, _id: -1 });
