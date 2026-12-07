import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'room_measurements' })
export class RoomMeasurement {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Room', required: true, index: true })
  roomId!: Types.ObjectId;
  @Prop({ type: Number, min: 0, max: 100000000, required: true })
  version!: number;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', index: true })
  measuredBy?: Types.ObjectId;
  @Prop({ type: Date, required: true })
  measuredAt!: Date;
  @Prop({ type: String, enum: ['rectangle', 'l_shape', 'polygon'], required: true })
  shapeType!: string;
  @Prop({ type: MongoSchema.Types.Mixed, required: true })
  geometry!: Record<string, unknown>;
  @Prop({ type: MongoSchema.Types.Mixed })
  fixtures?: Record<string, unknown>;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  areaM2!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  perimeterM!: Types.Decimal128;
  @Prop({ type: Number, min: 0, max: 100000000, required: true })
  cornerCount!: number;
  @Prop({ type: MongoSchema.Types.Decimal128, default: '0' })
  shrinkagePercent!: Types.Decimal128;
  @Prop({ type: MongoSchema.Types.Decimal128, required: true })
  cuttingAreaM2!: Types.Decimal128;
  createdAt!: Date;
  updatedAt!: Date;
}
export const RoomMeasurementSchema = SchemaFactory.createForClass(RoomMeasurement);
RoomMeasurementSchema.index({ roomId: 1, version: 1 }, { unique: true });
RoomMeasurementSchema.index({ createdAt: -1, _id: -1 });
