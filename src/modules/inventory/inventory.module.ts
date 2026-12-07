import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  StockBalanceController,
  StockMovementController,
  WarehouseController,
  WarehouseMaterialSettingController,
} from './inventory.controller';
import {
  StockBalanceRepository,
  StockMovementRepository,
  WarehouseMaterialSettingRepository,
  WarehouseRepository,
} from './inventory.repository';
import {
  StockBalanceService,
  StockMovementService,
  WarehouseMaterialSettingService,
  WarehouseService,
} from './inventory.service';
import { StockBalance, StockBalanceSchema } from './schemas/stock-balance.schema';
import { StockMovement, StockMovementSchema } from './schemas/stock-movement.schema';
import {
  WarehouseMaterialSetting,
  WarehouseMaterialSettingSchema,
} from './schemas/warehouse-material-setting.schema';
import { Warehouse, WarehouseSchema } from './schemas/warehouse.schema';
import { PostStockMovementWorkflow } from './workflows/post-stock-movement.workflow';
import { ReverseStockMovementWorkflow } from './workflows/reverse-stock-movement.workflow';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Warehouse.name, schema: WarehouseSchema },
      { name: StockMovement.name, schema: StockMovementSchema },
      { name: StockBalance.name, schema: StockBalanceSchema },
      { name: WarehouseMaterialSetting.name, schema: WarehouseMaterialSettingSchema },
    ]),
  ],
  controllers: [
    WarehouseController,
    StockMovementController,
    StockBalanceController,
    WarehouseMaterialSettingController,
  ],
  providers: [
    PostStockMovementWorkflow,
    ReverseStockMovementWorkflow,
    WarehouseService,
    StockMovementService,
    StockBalanceService,
    WarehouseMaterialSettingService,
    WarehouseRepository,
    StockMovementRepository,
    StockBalanceRepository,
    WarehouseMaterialSettingRepository,
  ],
  exports: [
    WarehouseService,
    StockMovementService,
    StockBalanceService,
    WarehouseMaterialSettingService,
    WarehouseRepository,
    StockMovementRepository,
    StockBalanceRepository,
    WarehouseMaterialSettingRepository,
  ],
})
export class InventoryModule {}
