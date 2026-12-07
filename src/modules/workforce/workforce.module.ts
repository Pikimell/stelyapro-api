import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module';
import { SchedulingModule } from '../scheduling/scheduling.module';
import { WorkLog, WorkLogSchema } from './schemas/work-log.schema';
import { WorkShift, WorkShiftSchema } from './schemas/work-shift.schema';
import { CloseWorkShiftWorkflow } from './workflows/close-work-shift.workflow';
import { WorkLogController, WorkShiftController } from './workforce.controller';
import { WorkLogRepository, WorkShiftRepository } from './workforce.repository';
import { WorkLogService, WorkShiftService } from './workforce.service';

@Module({
  imports: [
    CatalogModule,
    SchedulingModule,
    MongooseModule.forFeature([
      { name: WorkShift.name, schema: WorkShiftSchema },
      { name: WorkLog.name, schema: WorkLogSchema },
    ]),
  ],
  controllers: [WorkShiftController, WorkLogController],
  providers: [
    CloseWorkShiftWorkflow,
    WorkShiftService,
    WorkLogService,
    WorkShiftRepository,
    WorkLogRepository,
  ],
  exports: [WorkShiftService, WorkLogService, WorkShiftRepository, WorkLogRepository],
})
export class WorkforceModule {}
