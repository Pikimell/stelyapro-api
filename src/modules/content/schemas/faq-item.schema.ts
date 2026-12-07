import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'faq_items' })
export class FaqItem {
  @Prop({ type: String, required: true })
  question!: string;
  @Prop({ type: String, required: true })
  answer!: string;
  @Prop({ type: Number, min: 0, max: 100000000, default: 0 })
  sortOrder!: number;
  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const FaqItemSchema = SchemaFactory.createForClass(FaqItem);
FaqItemSchema.index({ createdAt: -1, _id: -1 });
FaqItemSchema.index({ isPublished: 1, sortOrder: 1, _id: 1 });
