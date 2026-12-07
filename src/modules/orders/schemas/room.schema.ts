import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'rooms' })
export class Room {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Order', required: true, index: true })
  orderId!: Types.ObjectId;
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({
    type: String,
    enum: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'],
    default: 'other',
  })
  roomType!: string;
  @Prop({ type: String })
  notes?: string;
  @Prop({ type: Number, min: 0, max: 100000000, default: 0 })
  sortOrder!: number;
  @Prop({ type: Number, default: 0 }) measurementRevision!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
export const RoomSchema = SchemaFactory.createForClass(Room);
RoomSchema.index({ createdAt: -1, _id: -1 });
RoomSchema.index({ orderId: 1, sortOrder: 1, _id: 1 });
