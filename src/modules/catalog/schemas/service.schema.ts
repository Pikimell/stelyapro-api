import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'services' })
export class Service {
  @Prop({ type: String, required: true, unique: true })
  code!: string;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: String, enum: ['m2', 'm', 'pcs'], required: true })
  unit!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  defaultSalePrice!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  defaultLaborCost!: Types.Decimal128;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const ServiceSchema = SchemaFactory.createForClass(Service);
ServiceSchema.index({ createdAt: -1, _id: -1 });
