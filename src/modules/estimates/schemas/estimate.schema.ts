import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'estimates' })
export class Estimate {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: Number, min: 0, max: 100000000, required: true })
  version!: number;
  @Prop({
    type: String,
    enum: ['draft', 'sent', 'accepted', 'rejected', 'superseded'],
    default: 'draft',
  })
  status!: string;
  @Prop({ type: String, enum: ['UAH'], default: 'UAH' })
  currency!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  subtotal!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  discountAmount!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  totalAmount!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  estimatedCost!: Types.Decimal128;
  @Prop({ type: Date })
  validUntil?: Date;
  @Prop({ type: Date })
  acceptedAt?: Date;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy!: Types.ObjectId;
  @Prop({
    type: [
      {
        roomId: { type: MongoSchema.Types.ObjectId, ref: 'Room' },
        catalogItemId: { type: MongoSchema.Types.ObjectId, ref: 'CatalogItem' },
        name: String,
        unit: String,
        quantity: MongoSchema.Types.Decimal128,
        unitPrice: MongoSchema.Types.Decimal128,
        unitCost: MongoSchema.Types.Decimal128,
        lineTotal: MongoSchema.Types.Decimal128,
        sortOrder: { type: Number, default: 0 },
      },
    ],
    default: [],
  })
  items!: {
    _id: Types.ObjectId;
    roomId?: Types.ObjectId;
    catalogItemId?: Types.ObjectId;
    name: string;
    unit: string;
    quantity: Types.Decimal128;
    unitPrice: Types.Decimal128;
    unitCost: Types.Decimal128;
    lineTotal: Types.Decimal128;
    sortOrder: number;
  }[];
  createdAt!: Date;
  updatedAt!: Date;
}
export const EstimateSchema = SchemaFactory.createForClass(Estimate);
EstimateSchema.index({ orderId: 1, version: 1 }, { unique: true });
EstimateSchema.index(
  { orderId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'accepted' } },
);
EstimateSchema.index({ createdAt: -1, _id: -1 });
