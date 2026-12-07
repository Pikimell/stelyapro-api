import { Module } from '@nestjs/common';
import { DatabaseModule } from './infrastructure/database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { CalculationsModule } from './modules/calculations/calculations.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ContentModule } from './modules/content/content.module';
import { CustomersModule } from './modules/customers/customers.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { EstimatesModule } from './modules/estimates/estimates.module';
import { HealthModule } from './modules/health/health.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { LeadsModule } from './modules/leads/leads.module';
import { MeasurementsModule } from './modules/measurements/measurements.module';
import { MediaModule } from './modules/media/media.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductionModule } from './modules/production/production.module';
import { ReportingModule } from './modules/reporting/reporting.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';
import { UsersModule } from './modules/users/users.module';
import { WorkforceModule } from './modules/workforce/workforce.module';

@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CustomersModule,
    LeadsModule,
    OrdersModule,
    MeasurementsModule,
    CatalogModule,
    EstimatesModule,
    EmployeesModule,
    SchedulingModule,
    WorkforceModule,
    InventoryModule,
    ProductionModule,
    PaymentsModule,
    ContentModule,
    MediaModule,
    CalculationsModule,
    ReportingModule,
  ],
})
export class AppModule {}
