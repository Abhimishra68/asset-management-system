import { Controller, Get, Res, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Response } from 'express';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private service: AnalyticsService) {}

  @Get('dashboard')
  async getDashboard() {
    return this.service.getDashboardKpis();
  }

  @Get('utilization')
  async getUtilization() {
    return this.service.getUtilizationStats();
  }

  @Get('maintenance')
  async getMaintenance() {
    return this.service.getMaintenanceFrequency();
  }

  @Get('department')
  async getDepartment() {
    return this.service.getDepartmentAllocationSummary();
  }

  @Get('heatmap')
  async getHeatmap() {
    return this.service.getBookingHeatmap();
  }

  @Get('export-csv')
  async exportCsv(@Res() res: Response) {
    const csvContent = await this.service.exportAssetsToCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=assets.csv');
    return res.status(200).send(csvContent);
  }
}
