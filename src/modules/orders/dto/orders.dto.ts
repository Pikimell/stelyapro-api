import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateOrderDto {
  @Field('id') customerId!: string;
  @Field('id', { optional: true }) managerId?: string;
  @Field('string') city!: string;
  @Field('string') streetAddress!: string;
  @Field('string', { optional: true }) apartment?: string;
  @Field('string', { optional: true }) accessNotes?: string;
  @Field('enum', { optional: true, values: ['website', 'phone', 'referral', 'manual', 'other'] })
  source?: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdateOrderDto extends PartialType(CreateOrderDto, { skipNullProperties: false }) {}

export class CreateRoomDto {
  @Field('string') name!: string;
  @Field('enum', {
    optional: true,
    values: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'],
  })
  roomType?: string;
  @Field('string', { optional: true }) notes?: string;
  @Field('integer', { optional: true }) sortOrder?: number;
}
export class UpdateRoomDto extends PartialType(CreateRoomDto, { skipNullProperties: false }) {}

export class CreateOrderStageHistoryDto {
  @Field('id') orderId!: string;
  @Field('string') fromStage!: string;
  @Field('string') toStage!: string;
  @Field('id') changedBy!: string;
  @Field('string', { optional: true }) reason?: string;
}
export class UpdateOrderStageHistoryDto extends PartialType(CreateOrderStageHistoryDto, {
  skipNullProperties: false,
}) {}

export class CreateOrderAttachmentDto {
  @Field('id') mediaFileId!: string;
  @Field('enum', { optional: true, values: ['photo', 'drawing', 'document', 'other'] })
  type?: string;
}
export class UpdateOrderAttachmentDto extends PartialType(CreateOrderAttachmentDto, {
  skipNullProperties: false,
}) {}

export class TransitionOrderDto {
  @Field('enum', {
    values: ['new', 'measured', 'approved', 'production', 'installation', 'completed', 'cancelled'],
  })
  toStage!: string;
  @Field('string', { optional: true }) reason?: string;
}
