import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { StockBalance } from './schemas/stock-balance.schema';
import { StockMovement } from './schemas/stock-movement.schema';
import { WarehouseMaterialSetting } from './schemas/warehouse-material-setting.schema';
import { Warehouse } from './schemas/warehouse.schema';

@Injectable()
export class WarehouseRepository extends ResourceRepository<Warehouse> {
  constructor(@InjectModel(Warehouse.name) model: Model<Warehouse>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name'],
      search: ['name', 'address'],
      filters: ['isActive'],
    });
  }
}

@Injectable()
export class StockMovementRepository extends ResourceRepository<StockMovement> {
  constructor(@InjectModel(StockMovement.name) model: Model<StockMovement>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'postedAt', 'status'],
      search: [],
      filters: ['warehouseId', 'orderId', 'teamId', 'status', 'type'],
    });
  }
}

@Injectable()
export class StockBalanceRepository extends ResourceRepository<StockBalance> {
  constructor(@InjectModel(StockBalance.name) model: Model<StockBalance>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'quantity'],
      search: [],
      filters: ['warehouseId', 'materialId'],
    });
  }
}

@Injectable()
export class WarehouseMaterialSettingRepository extends ResourceRepository<WarehouseMaterialSetting> {
  constructor(@InjectModel(WarehouseMaterialSetting.name) model: Model<WarehouseMaterialSetting>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'minimumQuantity'],
      search: [],
      filters: ['warehouseId', 'materialId'],
    });
  }
}
