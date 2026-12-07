import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'portfolio_projects' })
export class PortfolioProject {
  @Prop({ type: String, required: true })
  title!: string;
  @Prop({
    type: String,
    enum: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'],
    required: true,
  })
  roomType!: string;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  areaM2!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  totalPrice!: Types.Decimal128;
  @Prop({ type: String, required: true })
  installationDuration!: string;
  @Prop({ type: String, required: true })
  description!: string;
  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;
  @Prop({
    type: [
      {
        mediaFileId: { type: MongoSchema.Types.ObjectId, required: true, ref: 'MediaFile' },
        sortOrder: { type: Number, default: 0 },
        isCover: { type: Boolean, default: false },
      },
    ],
    default: [],
  })
  media!: { mediaFileId: Types.ObjectId; sortOrder: number; isCover: boolean }[];
  createdAt!: Date;
  updatedAt!: Date;
}
export const PortfolioProjectSchema = SchemaFactory.createForClass(PortfolioProject);
PortfolioProjectSchema.index({ createdAt: -1, _id: -1 });
