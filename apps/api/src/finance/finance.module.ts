import { Module } from '@nestjs/common';
import { RevenueController } from './revenue.controller';
import { RevenueService } from './revenue.service';
import { ExpenseController } from './expense.controller';
import { ExpenseService } from './expense.service';
import { SupplierController } from './supplier.controller';
import { SupplierService } from './supplier.service';

@Module({
  controllers: [RevenueController, ExpenseController, SupplierController],
  providers: [RevenueService, ExpenseService, SupplierService],
  exports: [RevenueService, ExpenseService, SupplierService],
})
export class FinanceModule {}
