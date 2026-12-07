import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'stock_movements' })
export class StockMovement {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Warehouse', required: true, index: true })
  warehouseId!: Types.ObjectId;
  @Prop({ type: String, enum: ['receipt', 'issue', 'return', 'adjustment'], required: true })
  type!: string;
  @Prop({ type: String, enum: ['draft', 'posted', 'reversed'], default: 'draft' })
  status!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', index: true })
  orderId?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Team', index: true })
  teamId?: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy!: Types.ObjectId;
  @Prop({ type: Date })
  postedAt?: Date;
  @Prop({ type: String })
  notes?: string;
  @Prop({
    type: [
      {
        materialId: { type: MongoSchema.Types.ObjectId, required: true, ref: 'Material' },
        quantity: { type: MongoSchema.Types.Decimal128, required: true },
        unitCost: { type: MongoSchema.Types.Decimal128, required: true },
      },
    ],
    default: [],
    required: true,
  })
  items!: { materialId: Types.ObjectId; quantity: Types.Decimal128; unitCost: Types.Decimal128 }[];
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'StockMovement' })
  reversalOf?: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
}
export const StockMovementSchema = SchemaFactory.createForClass(StockMovement);
StockMovementSchema.index(
  { reversalOf: 1 },
  { unique: true, partialFilterExpression: { reversalOf: { $type: 'objectId' } } },
);
StockMovementSchema.index({ createdAt: -1, _id: -1 });
StockMovementSchema.index({ warehouseId: 1, status: 1, createdAt: -1, _id: -1 });
