import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'order_stage_histories' })
export class OrderStageHistory {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: String, required: true })
  fromStage!: string;
  @Prop({ type: String, required: true })
  toStage!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  changedBy!: Types.ObjectId;
  @Prop({ type: String })
  reason?: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const OrderStageHistorySchema = SchemaFactory.createForClass(OrderStageHistory);
OrderStageHistorySchema.index({ orderId: 1, createdAt: -1 });
OrderStageHistorySchema.index({ createdAt: -1, _id: -1 });
