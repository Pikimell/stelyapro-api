import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'ceiling_solutions' })
export class CeilingSolution {
  @Prop({ type: String, required: true, unique: true })
  slug!: string;
  @Prop({ type: String, required: true })
  title!: string;
  @Prop({ type: String, required: true })
  description!: string;
  @Prop({ type: String, required: true })
  category!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  startingPrice!: Types.Decimal128;
  @Prop({ type: String, enum: ['m2', 'm', 'pcs'], required: true })
  priceUnit!: string;
  @Prop({ type: [String] })
  features?: string[];
  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;
  @Prop({ type: Number, min: 0, max: 100000000, default: 0 })
  sortOrder!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
export const CeilingSolutionSchema = SchemaFactory.createForClass(CeilingSolution);
CeilingSolutionSchema.index({ createdAt: -1, _id: -1 });
CeilingSolutionSchema.index({ isPublished: 1, sortOrder: 1, _id: 1 });
