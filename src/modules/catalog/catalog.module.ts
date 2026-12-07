import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CatalogItemController,
  MaterialCategoryController,
  MaterialController,
  ServiceController,
} from './catalog.controller';
import {
  CatalogItemRepository,
  MaterialCategoryRepository,
  MaterialRepository,
  ServiceRepository,
} from './catalog.repository';
import {
  CatalogItemService,
  MaterialCategoryService,
  MaterialService,
  ServiceService,
} from './catalog.service';
import { CatalogItem, CatalogItemSchema } from './schemas/catalog-item.schema';
import { MaterialCategory, MaterialCategorySchema } from './schemas/material-category.schema';
import { Material, MaterialSchema } from './schemas/material.schema';
import { Service, ServiceSchema } from './schemas/service.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MaterialCategory.name, schema: MaterialCategorySchema },
      { name: Material.name, schema: MaterialSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: CatalogItem.name, schema: CatalogItemSchema },
    ]),
  ],
  controllers: [
    MaterialCategoryController,
    MaterialController,
    ServiceController,
    CatalogItemController,
  ],
  providers: [
    MaterialCategoryService,
    MaterialService,
    ServiceService,
    CatalogItemService,
    MaterialCategoryRepository,
    MaterialRepository,
    ServiceRepository,
    CatalogItemRepository,
  ],
  exports: [
    MaterialCategoryService,
    MaterialService,
    ServiceService,
    CatalogItemService,
    MaterialCategoryRepository,
    MaterialRepository,
    ServiceRepository,
    CatalogItemRepository,
  ],
})
export class CatalogModule {}
