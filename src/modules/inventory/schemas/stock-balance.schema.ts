import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'stock_balances' })
export class StockBalance {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Warehouse', required: true, index: true })
  warehouseId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Material', required: true, index: true })
  materialId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  quantity!: Types.Decimal128;
  createdAt!: Date;
  updatedAt!: Date;
}
export const StockBalanceSchema = SchemaFactory.createForClass(StockBalance);
StockBalanceSchema.index({ warehouseId: 1, materialId: 1 }, { unique: true });
StockBalanceSchema.index({ createdAt: -1, _id: -1 });
