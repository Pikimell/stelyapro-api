import { Module } from '@nestjs/common';
import { DatabaseModule } from './infrastructure/database/database.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CustomersModule } from './modules/customers/customers.module';
import { LeadsModule } from './modules/leads/leads.module';
import { OrdersModule } from './modules/orders/orders.module';
import { MeasurementsModule } from './modules/measurements/measurements.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { EstimatesModule } from './modules/estimates/estimates.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';
import { WorkforceModule } from './modules/workforce/workforce.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { ProductionModule } from './modules/production/production.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ContentModule } from './modules/content/content.module';
import { MediaModule } from './modules/media/media.module';
import { CalculationsModule } from './modules/calculations/calculations.module';
import { ReportingModule } from './modules/reporting/reporting.module';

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
