import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'payments' })
export class Payment {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: String, enum: ['payment', 'refund'], default: 'payment' })
  type!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  amount!: Types.Decimal128;
  @Prop({ type: String, enum: ['UAH'], default: 'UAH' })
  currency!: string;
  @Prop({ type: String, enum: ['cash', 'bank_transfer', 'card', 'other'], required: true })
  method!: string;
  @Prop({ type: String, enum: ['pending', 'completed', 'failed', 'cancelled'], default: 'pending' })
  status!: string;
  @Prop({ type: Date })
  paidAt?: Date;
  @Prop({ type: String })
  externalReference?: string;
  @Prop({ type: String })
  notes?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const PaymentSchema = SchemaFactory.createForClass(Payment);
PaymentSchema.index({ orderId: 1, createdAt: -1 });
PaymentSchema.index({ createdAt: -1, _id: -1 });
