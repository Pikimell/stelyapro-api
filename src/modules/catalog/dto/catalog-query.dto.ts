import { Transform } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListMaterialCategoryQueryDto extends PaginationQueryDto {}

export class ListMaterialQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) categoryId?: string;
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}

export class ListServiceQueryDto extends PaginationQueryDto {
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}

export class ListCatalogItemQueryDto extends PaginationQueryDto {
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}
