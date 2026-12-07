import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OrdersModule } from '../orders/orders.module';
import { RoomMeasurementController } from './measurements.controller';
import { RoomMeasurementRepository } from './measurements.repository';
import { RoomMeasurementService } from './measurements.service';
import { RoomMeasurement, RoomMeasurementSchema } from './schemas/room-measurement.schema';

@Module({
  imports: [
    OrdersModule,
    MongooseModule.forFeature([{ name: RoomMeasurement.name, schema: RoomMeasurementSchema }]),
  ],
  controllers: [RoomMeasurementController],
  providers: [RoomMeasurementService, RoomMeasurementRepository],
  exports: [RoomMeasurementService, RoomMeasurementRepository],
})
export class MeasurementsModule {}
