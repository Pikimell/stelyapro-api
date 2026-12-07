import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'media_files' })
export class MediaFile {
  @Prop({ type: String, required: true, unique: true })
  storageKey!: string;
  @Prop({ type: String, required: true })
  mimeType!: string;
  @Prop({ type: Number, min: 0, max: 100000000, required: true })
  sizeBytes!: number;
  @Prop({ type: String, required: true })
  originalName!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  uploadedBy!: Types.ObjectId;
  @Prop({ type: String, enum: ['pending', 'ready'], default: 'pending' })
  status!: string;
  createdAt!: Date;
  updatedAt!: Date;
}
export const MediaFileSchema = SchemaFactory.createForClass(MediaFile);
MediaFileSchema.index({ createdAt: -1, _id: -1 });
