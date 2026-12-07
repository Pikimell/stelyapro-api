import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'materials' })
export class Material {
  @Prop({ type: String, required: true, unique: true })
  sku!: string;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'MaterialCategory', required: true, index: true })
  categoryId!: Types.ObjectId;
  @Prop({ type: String, enum: ['m2', 'm', 'pcs'], required: true })
  unit!: string;
  @Prop({ type: String })
  manufacturer?: string;
  @Prop({ type: MongoSchema.Types.Mixed })
  attributes?: Record<string, unknown>;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  defaultPurchasePrice!: Types.Decimal128;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const MaterialSchema = SchemaFactory.createForClass(Material);
MaterialSchema.index({ createdAt: -1, _id: -1 });
