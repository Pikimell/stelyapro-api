import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MeasurementsModule } from '../measurements/measurements.module';
import { OrdersModule } from '../orders/orders.module';
import { ProductionJobController } from './production.controller';
import { ProductionJobRepository } from './production.repository';
import { ProductionJobService } from './production.service';
import { ProductionJob, ProductionJobSchema } from './schemas/production-job.schema';
import { CompleteProductionJobWorkflow } from './workflows/complete-production-job.workflow';

@Module({
  imports: [
    MeasurementsModule,
    OrdersModule,
    MongooseModule.forFeature([{ name: ProductionJob.name, schema: ProductionJobSchema }]),
  ],
  controllers: [ProductionJobController],
  providers: [CompleteProductionJobWorkflow, ProductionJobService, ProductionJobRepository],
  exports: [ProductionJobService, ProductionJobRepository],
})
export class ProductionModule {}
