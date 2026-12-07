import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'material_categories' })
export class MaterialCategory {
  @Prop({ type: String, required: true })
  name!: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const MaterialCategorySchema = SchemaFactory.createForClass(MaterialCategory);
MaterialCategorySchema.index({ createdAt: -1, _id: -1 });
