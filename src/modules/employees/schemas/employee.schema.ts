import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'employees' })
export class Employee {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', index: true })
  userId?: Types.ObjectId;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: String, required: true })
  phone!: string;
  @Prop({ type: String, required: true })
  position!: string;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const EmployeeSchema = SchemaFactory.createForClass(Employee);
EmployeeSchema.index({ createdAt: -1, _id: -1 });
