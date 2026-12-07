import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { CalculationsController } from './calculations.controller';
import { CalculationsPublicController } from './calculations.public.controller';
import { CalculationsRepository } from './calculations.repository';
import { CalculationsService } from './calculations.service';
@Module({
  imports: [CatalogModule],
  providers: [CalculationsRepository, CalculationsService],
  controllers: [CalculationsController, CalculationsPublicController],
  exports: [CalculationsService],
})
export class CalculationsModule {}
