import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'warehouse_material_settings' })
export class WarehouseMaterialSetting {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Warehouse', required: true, index: true })
  warehouseId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Material', required: true, index: true })
  materialId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  minimumQuantity!: Types.Decimal128;
  createdAt!: Date;
  updatedAt!: Date;
}
export const WarehouseMaterialSettingSchema =
  SchemaFactory.createForClass(WarehouseMaterialSetting);
WarehouseMaterialSettingSchema.index({ warehouseId: 1, materialId: 1 }, { unique: true });
WarehouseMaterialSettingSchema.index({ createdAt: -1, _id: -1 });
