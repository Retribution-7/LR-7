import { Controller, Get, Query } from '@nestjs/common';
import { ZodQueryPipe } from '../../common/pipes/zod-validation.pipe';
import { payrollQuerySchema, type PayrollQuery } from './dto/report.dto';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('payroll')
  payroll(@Query(new ZodQueryPipe(payrollQuerySchema)) query: PayrollQuery) {
    return this.reports.payroll(query);
  }
}
