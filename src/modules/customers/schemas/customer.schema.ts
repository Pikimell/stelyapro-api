import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'customers' })
export class Customer {
  @Prop({ type: String, enum: ['individual', 'company'], default: 'individual' })
  type!: string;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: String, required: true })
  phone!: string;
  @Prop({ type: String })
  email?: string;
  @Prop({ type: String })
  notes?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const CustomerSchema = SchemaFactory.createForClass(Customer);
CustomerSchema.index({ createdAt: -1, _id: -1 });
