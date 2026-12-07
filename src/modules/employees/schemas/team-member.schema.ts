import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, strict: 'throw', collection: 'team_members' })
export class TeamMember {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Team', required: true, index: true })
  teamId!: Types.ObjectId;
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Employee', required: true, index: true })
  employeeId!: Types.ObjectId;
  @Prop({ type: Date, required: true })
  joinedAt!: Date;
  @Prop({ type: Date })
  leftAt?: Date;
  createdAt!: Date;
  updatedAt!: Date;
}
export const TeamMemberSchema = SchemaFactory.createForClass(TeamMember);
TeamMemberSchema.index(
  { teamId: 1, employeeId: 1 },
  { unique: true, partialFilterExpression: { leftAt: null } },
);
TeamMemberSchema.index({ createdAt: -1, _id: -1 });
