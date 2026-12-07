import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { CatalogItem } from './schemas/catalog-item.schema';
import { MaterialCategory } from './schemas/material-category.schema';
import { Material } from './schemas/material.schema';
import { Service } from './schemas/service.schema';

@Injectable()
export class MaterialCategoryRepository extends ResourceRepository<MaterialCategory> {
  constructor(@InjectModel(MaterialCategory.name) model: Model<MaterialCategory>) {
    super(model, { sort: ['createdAt', 'updatedAt', 'name'], search: ['name'], filters: [] });
  }
}

@Injectable()
export class MaterialRepository extends ResourceRepository<Material> {
  constructor(@InjectModel(Material.name) model: Model<Material>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'sku', 'defaultPurchasePrice'],
      search: ['name', 'sku', 'manufacturer'],
      filters: ['categoryId', 'isActive'],
    });
  }
}

@Injectable()
export class ServiceRepository extends ResourceRepository<Service> {
  constructor(@InjectModel(Service.name) model: Model<Service>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'code', 'defaultSalePrice'],
      search: ['name', 'code'],
      filters: ['isActive'],
    });
  }
}

@Injectable()
export class CatalogItemRepository extends ResourceRepository<CatalogItem> {
  constructor(@InjectModel(CatalogItem.name) model: Model<CatalogItem>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'code', 'salePrice'],
      search: ['name', 'code'],
      filters: ['isActive'],
    });
  }
}
