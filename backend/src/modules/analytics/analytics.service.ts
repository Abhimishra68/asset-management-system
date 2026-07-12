import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssetStatus, BookingStatus, TransferStatus, AllocationStatus } from '@assetflow/shared';

@Injectable()
export class AnalyticsService {
  private cachedKpis: any = null;
  private cacheTimestamp = 0;

  constructor(private prisma: PrismaService) {}

  /**
   * Get Dashboard KPIs with a 30-second in-memory cache
   */
  async getDashboardKpis() {
    const nowTime = Date.now();
    if (this.cachedKpis && nowTime - this.cacheTimestamp < 30 * 1000) {
      return this.cachedKpis;
    }

    const today = new Date();

    const [
      totalAssets,
      allocatedAssets,
      availableAssets,
      maintenanceAssets,
      overdueReturns,
      pendingTransfers,
      activeBookings,
    ] = await Promise.all([
      this.prisma.asset.count(),
      this.prisma.asset.count({ where: { status: AssetStatus.Allocated } }),
      this.prisma.asset.count({ where: { status: AssetStatus.Available } }),
      this.prisma.asset.count({ where: { status: AssetStatus.UnderMaintenance } }),
      this.prisma.allocation.count({
        where: {
          status: AllocationStatus.Active,
          expectedReturnDate: { lt: today },
        },
      }),
      this.prisma.transferRequest.count({
        where: { status: TransferStatus.Requested },
      }),
      this.prisma.booking.count({
        where: {
          status: { in: [BookingStatus.Upcoming, BookingStatus.Ongoing] },
        },
      }),
    ]);

    const data = {
      totalAssets,
      allocatedAssets,
      availableAssets,
      maintenanceAssets,
      overdueReturns,
      pendingTransfers,
      activeBookings,
    };

    this.cachedKpis = data;
    this.cacheTimestamp = nowTime;

    return data;
  }

  /**
   * Get asset utilization data
   */
  async getUtilizationStats() {
    const rawGroup = await this.prisma.asset.groupBy({
      by: ['status'],
      _count: {
        _all: true,
      },
    });

    return rawGroup.map(g => ({
      status: g.status,
      count: g._count._all,
    }));
  }

  /**
   * Get maintenance frequencies grouped by category
   */
  async getMaintenanceFrequency() {
    const requests = await this.prisma.maintenanceRequest.findMany({
      include: {
        asset: {
          include: { category: true },
        },
      },
    });

    // Group in memory for portability across SQLite/Postgres schemas
    const categoryCounts: Record<string, number> = {};
    for (const r of requests) {
      const catName = r.asset?.category?.name || 'Uncategorized';
      categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
    }

    return Object.entries(categoryCounts).map(([category, count]) => ({
      category,
      count,
    }));
  }

  /**
   * Get department allocations summary
   */
  async getDepartmentAllocationSummary() {
    const activeAllocations = await this.prisma.allocation.findMany({
      where: { status: AllocationStatus.Active },
    });

    const departments = await this.prisma.department.findMany();
    const employees = await this.prisma.employee.findMany();

    const deptCounts: Record<string, number> = {};

    // Group allocations to departments directly and indirectly through employees
    for (const alloc of activeAllocations) {
      if (alloc.holderType === 'Department') {
        const dept = departments.find(d => d.id === alloc.holderId);
        if (dept) {
          deptCounts[dept.name] = (deptCounts[dept.name] || 0) + 1;
        }
      } else if (alloc.holderType === 'Employee') {
        const emp = employees.find(e => e.id === alloc.holderId);
        if (emp && emp.departmentId) {
          const dept = departments.find(d => d.id === emp.departmentId);
          if (dept) {
            deptCounts[dept.name] = (deptCounts[dept.name] || 0) + 1;
          }
        }
      }
    }

    return Object.entries(deptCounts).map(([department, count]) => ({
      department,
      count,
    }));
  }

  /**
   * Get bookings heatmap (hourly peak usage)
   */
  async getBookingHeatmap() {
    const bookings = await this.prisma.booking.findMany();
    const hourlyCounts: Record<number, number> = {};

    // Initialize 24 hours
    for (let i = 0; i < 24; i++) {
      hourlyCounts[i] = 0;
    }

    for (const b of bookings) {
      const hour = new Date(b.startTime).getUTCHours();
      hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
    }

    return Object.entries(hourlyCounts).map(([hour, count]) => ({
      hour: parseInt(hour),
      count,
    }));
  }

  /**
   * Export assets catalog as CSV
   */
  async exportAssetsToCsv() {
    const assets = await this.prisma.asset.findMany({
      include: { category: true },
    });

    const headers = ['Asset ID', 'Tag', 'Name', 'Category', 'Status', 'Location', 'Acquisition Cost'];
    const rows = assets.map(a => [
      a.id,
      a.assetTag,
      `"${a.name.replace(/"/g, '""')}"`,
      a.category?.name || '—',
      a.status,
      a.location ? `"${a.location.replace(/"/g, '""')}"` : '—',
      a.acquisitionCost ? a.acquisitionCost.toString() : '0.00',
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    return csvContent;
  }
}
