import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'work_shifts' })
export class WorkShift {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', required: true })
  employeeId!: Types.ObjectId;
  @Prop({ type: Date, required: true })
  startedAt!: Date;
  @Prop({ type: Date })
  endedAt?: Date;
  @Prop({ type: String })
  notes?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const WorkShiftSchema = SchemaFactory.createForClass(WorkShift);
WorkShiftSchema.index(
  { employeeId: 1 },
  { unique: true, partialFilterExpression: { endedAt: null } },
);
WorkShiftSchema.index({ createdAt: -1, _id: -1 });
