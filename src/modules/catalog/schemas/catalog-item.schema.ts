import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'catalog_items' })
export class CatalogItem {
  @Prop({ type: String, required: true, unique: true })
  code!: string;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: String, enum: ['m2', 'm', 'pcs'], required: true })
  unit!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  salePrice!: Types.Decimal128;
  @Prop({ type: String, enum: ['area', 'perimeter', 'quantity', 'manual'], required: true })
  calculationBasis!: string;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  @Prop({
    type: [
      {
        materialId: { type: MongoSchema.Types.ObjectId, required: true, ref: 'Material' },
        quantityPerUnit: { type: MongoSchema.Types.Decimal128, required: true },
      },
    ],
    default: [],
  })
  materials!: { materialId: Types.ObjectId; quantityPerUnit: Types.Decimal128 }[];
  @Prop({
    type: [
      {
        serviceId: { type: MongoSchema.Types.ObjectId, required: true, ref: 'Service' },
        quantityPerUnit: { type: MongoSchema.Types.Decimal128, required: true },
      },
    ],
    default: [],
  })
  services!: { serviceId: Types.ObjectId; quantityPerUnit: Types.Decimal128 }[];
  createdAt!: Date;
  updatedAt!: Date;
}
export const CatalogItemSchema = SchemaFactory.createForClass(CatalogItem);
CatalogItemSchema.index({ createdAt: -1, _id: -1 });
