import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CatalogItemService,
  MaterialCategoryService,
  MaterialService,
  ServiceService,
} from './catalog.service';
import {
  ListCatalogItemQueryDto,
  ListMaterialCategoryQueryDto,
  ListMaterialQueryDto,
  ListServiceQueryDto,
} from './dto/catalog-query.dto';
import {
  CatalogItemResponseDto,
  MaterialCategoryResponseDto,
  MaterialResponseDto,
  ServiceResponseDto,
} from './dto/catalog-response.dto';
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

@ApiTags('catalog')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/material-categories')
export class MaterialCategoryController {
  constructor(private readonly service: MaterialCategoryService) {}
  @Get()
  @ApiOperation({
    summary: 'List material-categories',
    description: 'sortBy: createdAt, updatedAt, name. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(MaterialCategoryResponseDto)
  list(@Query() query: ListMaterialCategoryQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: MaterialCategoryResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: MaterialCategoryResponseDto })
  create(@Body() data: CreateMaterialCategoryDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: MaterialCategoryResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateMaterialCategoryDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('catalog')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/materials')
export class MaterialController {
  constructor(private readonly service: MaterialService) {}
  @Get()
  @ApiOperation({
    summary: 'List materials',
    description:
      'sortBy: createdAt, updatedAt, name, sku, defaultPurchasePrice. Filters: categoryId, isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(MaterialResponseDto)
  list(@Query() query: ListMaterialQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: MaterialResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: MaterialResponseDto })
  create(@Body() data: CreateMaterialDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: MaterialResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateMaterialDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('catalog')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/services')
export class ServiceController {
  constructor(private readonly service: ServiceService) {}
  @Get()
  @ApiOperation({
    summary: 'List services',
    description:
      'sortBy: createdAt, updatedAt, name, code, defaultSalePrice. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(ServiceResponseDto)
  list(@Query() query: ListServiceQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: ServiceResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: ServiceResponseDto })
  create(@Body() data: CreateServiceDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: ServiceResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateServiceDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('catalog')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/catalog-items')
export class CatalogItemController {
  constructor(private readonly service: CatalogItemService) {}
  @Get()
  @ApiOperation({
    summary: 'List catalog-items',
    description:
      'sortBy: createdAt, updatedAt, name, code, salePrice. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(CatalogItemResponseDto)
  list(@Query() query: ListCatalogItemQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: CatalogItemResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: CatalogItemResponseDto })
  create(@Body() data: CreateCatalogItemDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: CatalogItemResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateCatalogItemDto) {
    return this.service.update(id, data);
  }
}
