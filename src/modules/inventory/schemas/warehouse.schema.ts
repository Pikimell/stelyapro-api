import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'warehouses' })
export class Warehouse {
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: String })
  address?: string;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const WarehouseSchema = SchemaFactory.createForClass(Warehouse);
WarehouseSchema.index({ createdAt: -1, _id: -1 });
