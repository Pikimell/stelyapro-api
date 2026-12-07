import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'appointments' })
export class Appointment {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: String, enum: ['measurement', 'installation', 'service'], required: true })
  type!: string;
  @Prop({ type: Date, required: true })
  startsAt!: Date;
  @Prop({ type: Date, required: true })
  endsAt!: Date;
  @Prop({
    type: String,
    enum: ['planned', 'en_route', 'in_progress', 'completed', 'cancelled'],
    default: 'planned',
  })
  status!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Team', index: true })
  teamId?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', index: true })
  employeeId?: Types.ObjectId;
  @Prop({ type: String })
  notes?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const AppointmentSchema = SchemaFactory.createForClass(Appointment);
AppointmentSchema.index({ orderId: 1, createdAt: -1 });
AppointmentSchema.index({ createdAt: -1, _id: -1 });
AppointmentSchema.index({ startsAt: 1, _id: 1 });
