import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import {
  CatalogItemRepository,
  MaterialCategoryRepository,
  MaterialRepository,
  ServiceRepository,
} from './catalog.repository';
import {
  CreateCatalogItemDto,
  CreateMaterialCategoryDto,
  CreateMaterialDto,
  CreateServiceDto,
  UpdateCatalogItemDto,
  UpdateMaterialCategoryDto,
  UpdateMaterialDto,
  UpdateServiceDto,
} from './dto/catalog.dto';

@Injectable()
export class MaterialCategoryService {
  constructor(
    readonly repository: MaterialCategoryRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateMaterialCategoryDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateMaterialCategoryDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}

@Injectable()
export class MaterialService {
  constructor(
    readonly repository: MaterialRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateMaterialDto) {
    await this.references.check(data, { categoryId: 'MaterialCategory' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateMaterialDto) {
    await this.references.check(data, { categoryId: 'MaterialCategory' });
    return this.repository.update(id, data);
  }
}

@Injectable()
export class ServiceService {
  constructor(
    readonly repository: ServiceRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateServiceDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateServiceDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}

@Injectable()
export class CatalogItemService {
  constructor(
    readonly repository: CatalogItemRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateCatalogItemDto) {
    for (const [items, key, model] of [
      [data.materials, 'materialId', 'Material'],
      [data.services, 'serviceId', 'Service'],
    ] as const) {
      const seen = new Set<string>();
      for (const item of items ?? []) {
        const id = 'materialId' in item ? item.materialId : item.serviceId;
        if (seen.has(id) || Number(item.quantityPerUnit) <= 0)
          throw new BadRequestException(
            'Components must have unique references and positive quantities',
          );
        seen.add(id);
        await this.references.check({ [key]: id }, { [key]: model });
      }
    }

    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateCatalogItemDto) {
    for (const [items, key, model] of [
      [data.materials, 'materialId', 'Material'],
      [data.services, 'serviceId', 'Service'],
    ] as const) {
      const seen = new Set<string>();
      for (const item of items ?? []) {
        const id = 'materialId' in item ? item.materialId : item.serviceId;
        if (seen.has(id) || Number(item.quantityPerUnit) <= 0)
          throw new BadRequestException(
            'Components must have unique references and positive quantities',
          );
        seen.add(id);
        await this.references.check({ [key]: id }, { [key]: model });
      }
    }

    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}
