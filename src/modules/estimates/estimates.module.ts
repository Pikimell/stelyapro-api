import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module';
import { OrdersModule } from '../orders/orders.module';
import { EstimateController } from './estimates.controller';
import { EstimateRepository } from './estimates.repository';
import { EstimateService } from './estimates.service';
import { Estimate, EstimateSchema } from './schemas/estimate.schema';
import { AcceptEstimateWorkflow } from './workflows/accept-estimate.workflow';

@Module({
  imports: [
    OrdersModule,
    CatalogModule,
    MongooseModule.forFeature([{ name: Estimate.name, schema: EstimateSchema }]),
  ],
  controllers: [EstimateController],
  providers: [AcceptEstimateWorkflow, EstimateService, EstimateRepository],
  exports: [EstimateService, EstimateRepository],
})
export class EstimatesModule {}
