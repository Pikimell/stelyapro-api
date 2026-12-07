import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'users' })
export class User {
  @Prop({ type: String, required: true, unique: true })
  email!: string;
  @Prop({ type: String, required: true })
  displayName!: string;
  @Prop({
    type: String,
    enum: ['admin', 'manager', 'warehouse', 'measurer', 'installer'],
    required: true,
  })
  role!: string;
  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
  @Prop({ type: String, required: true, select: false })
  passwordHash!: string;
  @Prop({ type: Number, default: 0, select: false }) authVersion!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ createdAt: -1, _id: -1 });
