import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'order_attachments' })
export class OrderAttachment {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'MediaFile', required: true, index: true })
  mediaFileId!: Types.ObjectId;
  @Prop({ type: String, enum: ['photo', 'drawing', 'document', 'other'], default: 'other' })
  type!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  uploadedBy!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
}
export const OrderAttachmentSchema = SchemaFactory.createForClass(OrderAttachment);
OrderAttachmentSchema.index({ createdAt: -1, _id: -1 });
