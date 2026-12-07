import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'teams' })
export class Team {
  @Prop({ type: String, required: true })
  name!: string;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', index: true })
  leaderId?: Types.ObjectId;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
export const TeamSchema = SchemaFactory.createForClass(Team);
TeamSchema.index({ createdAt: -1, _id: -1 });
