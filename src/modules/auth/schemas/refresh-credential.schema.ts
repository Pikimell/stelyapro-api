import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'auth_refresh_credentials', strict: 'throw' })
export class RefreshCredential {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'AuthSession', required: true, index: true })
  sessionId!: Types.ObjectId;
  @Prop({ type: String, required: true, unique: true, select: false }) tokenHash!: string;
  @Prop({ type: Date, required: true }) expiresAt!: Date;
  @Prop({ type: Date, default: null }) usedAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
export const RefreshCredentialSchema = SchemaFactory.createForClass(RefreshCredential);
RefreshCredentialSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
