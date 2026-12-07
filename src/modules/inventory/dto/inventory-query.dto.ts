import { Transform } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListWarehouseQueryDto extends PaginationQueryDto {
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}

export class ListStockMovementQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) warehouseId?: string;
  @Field('enum', { optional: true, values: ['receipt', 'issue', 'return', 'adjustment'] })
  type?: string;
  @Field('enum', { optional: true, values: ['draft', 'posted', 'reversed'] }) status?: string;
  @Field('id', { optional: true }) orderId?: string;
  @Field('id', { optional: true }) teamId?: string;
}

export class ListStockBalanceQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) warehouseId?: string;
  @Field('id', { optional: true }) materialId?: string;
}

export class ListWarehouseMaterialSettingQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) warehouseId?: string;
  @Field('id', { optional: true }) materialId?: string;
}
