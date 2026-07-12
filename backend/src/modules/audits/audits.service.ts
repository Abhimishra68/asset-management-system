import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuditCycleDto } from './dto/create-audit-cycle.dto';
import { AssignAuditorsDto } from './dto/assign-auditors.dto';
import { UpdateAuditRecordDto } from './dto/update-audit-record.dto';
import { AuditCycleStatus, AuditResult, AssetStatus } from '@assetflow/shared';

@Injectable()
export class AuditsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create an audit cycle and populate audit records for all scoped assets
   */
  async createCycle(dto: CreateAuditCycleDto) {
    const start = new Date(dto.dateRangeStart);
    const end = new Date(dto.dateRangeEnd);

    if (start >= end) {
      throw new BadRequestException('Start date must be before end date.');
    }

    // 1. Find scoped assets
    const whereClause: any = {
      status: { notIn: [AssetStatus.Retired, AssetStatus.Disposed] },
    };

    if (dto.scopeLocation) {
      whereClause.location = { contains: dto.scopeLocation, mode: 'insensitive' };
    }

    if (dto.scopeDepartmentId) {
      // Find assets allocated to employees of this department or to the department itself
      // To keep it simple, we match assets currently held in allocations matching departmentId
      const activeAllocations = await this.prisma.allocation.findMany({
        where: {
          status: 'Active',
          OR: [
            { holderType: 'Department', holderId: dto.scopeDepartmentId },
            {
              holderType: 'Employee',
              holderId: {
                in: (await this.prisma.employee.findMany({
                  where: { departmentId: dto.scopeDepartmentId },
                  select: { id: true },
                })).map(e => e.id),
              },
            },
          ],
        },
        select: { assetId: true },
      });

      const assetIds = activeAllocations.map(a => a.assetId);
      whereClause.id = { in: assetIds };
    }

    const scopedAssets = await this.prisma.asset.findMany({
      where: whereClause,
      select: { id: true },
    });

    if (scopedAssets.length === 0) {
      throw new BadRequestException('No assets found matching the specified scope parameters.');
    }

    // 2. Create Audit Cycle and Audit Records in a single transaction
    return this.prisma.$transaction(async (tx) => {
      const cycle = await tx.auditCycle.create({
        data: {
          scopeDepartmentId: dto.scopeDepartmentId || null,
          scopeLocation: dto.scopeLocation || null,
          dateRangeStart: start,
          dateRangeEnd: end,
          status: AuditCycleStatus.Open,
        },
      });

      const recordsData = scopedAssets.map(asset => ({
        auditCycleId: cycle.id,
        assetId: asset.id,
      }));

      await tx.auditRecord.createMany({
        data: recordsData,
      });

      return tx.auditCycle.findUnique({
        where: { id: cycle.id },
        include: { records: { include: { asset: true } } },
      });
    }, { timeout: 15000 });
  }

  /**
   * Assign auditors to an open cycle (atomic sync pattern)
   */
  async assignAuditors(id: string, dto: AssignAuditorsDto) {
    const cycle = await this.prisma.auditCycle.findUnique({
      where: { id },
    });

    if (!cycle) {
      throw new NotFoundException('Audit cycle not found');
    }

    if (cycle.status !== AuditCycleStatus.Open) {
      throw new BadRequestException('Cannot assign auditors to a closed cycle.');
    }

    // Sync assignments in a transaction
    await this.prisma.$transaction(async (tx) => {
      // Clear previous assignments for this cycle
      await tx.auditAssignment.deleteMany({
        where: { auditCycleId: id },
      });
      // Insert new ones
      await tx.auditAssignment.createMany({
        data: dto.auditorIds.map(auditorId => ({
          auditCycleId: id,
          auditorId,
        })),
      });
    }, { timeout: 15000 });

    return this.getCycleDetails(id);
  }

  /**
   * Update checklist record (Auditor action)
   */
  async updateRecord(recordId: string, dto: UpdateAuditRecordDto, userId: string) {
    const record = await this.prisma.auditRecord.findUnique({
      where: { id: recordId },
      include: { auditCycle: { include: { assignments: true } } },
    });

    if (!record) {
      throw new NotFoundException('Audit record not found');
    }

    if (record.auditCycle.status !== AuditCycleStatus.Open) {
      throw new BadRequestException('Cannot update records on a closed audit cycle.');
    }

    // Verify user is assigned auditor (or Admin)
    const isAssigned = record.auditCycle.assignments.some(a => a.auditorId === userId);
    const userRole = (await this.prisma.employee.findUnique({ where: { id: userId } }))?.role;
    if (!isAssigned && userRole !== 'Admin') {
      throw new BadRequestException('You are not an assigned auditor for this cycle.');
    }

    return this.prisma.auditRecord.update({
      where: { id: recordId },
      data: { result: dto.result as any },
      include: { asset: true },
    });
  }

  /**
   * Get cycle details with full records and resolved auditor details
   */
  async getCycleDetails(id: string) {
    const cycle = await this.prisma.auditCycle.findUnique({
      where: { id },
      include: {
        records: { include: { asset: true } },
        assignments: true,
      },
    });

    if (!cycle) throw new NotFoundException('Audit cycle not found');

    // Resolve auditor employee details
    const auditorIds = cycle.assignments.map(a => a.auditorId);
    const auditors = await this.prisma.employee.findMany({
      where: { id: { in: auditorIds } },
      select: { id: true, name: true, email: true, role: true },
    });

    const auditorMap = new Map(auditors.map(a => [a.id, a]));

    return {
      ...cycle,
      assignments: cycle.assignments.map(a => ({
        ...a,
        auditor: auditorMap.get(a.auditorId) || null,
      })),
    };
  }

  /**
   * List all audit cycles
   */
  async listCycles() {
    return this.prisma.auditCycle.findMany({
      orderBy: { createdAt: 'desc' },
      include: { assignments: true },
    });
  }

  /**
   * Auto-generate discrepancy report (returns all Missing / Damaged assets)
   */
  async getDiscrepancyReport(id: string) {
    return this.prisma.auditRecord.findMany({
      where: {
        auditCycleId: id,
        result: { in: [AuditResult.Missing, AuditResult.Damaged] as any },
      },
      include: { asset: true },
    });
  }

  /**
   * Close Audit Cycle (Admin Only)
   * Set status = Closed. Flip Missing assets status to Lost in a transaction lock.
   */
  async closeCycle(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const cycle = await tx.auditCycle.findUnique({
        where: { id },
        include: { records: true },
      });

      if (!cycle) {
        throw new NotFoundException('Audit cycle not found');
      }

      if (cycle.status !== AuditCycleStatus.Open) {
        throw new BadRequestException('Audit cycle is already closed.');
      }

      // Close the cycle
      await tx.auditCycle.update({
        where: { id },
        data: { status: AuditCycleStatus.Closed },
      });

      // Find all Missing records in this cycle
      const missingRecords = cycle.records.filter(r => r.result === AuditResult.Missing);
      
      if (missingRecords.length > 0) {
        const missingAssetIds = missingRecords.map(r => r.assetId);

        // Lock rows to prevent state updates
        await tx.$queryRaw`SELECT * FROM "Asset" WHERE id = ANY(${missingAssetIds}) FOR UPDATE`;

        // Update all missing assets status to Lost
        await tx.asset.updateMany({
          where: { id: { in: missingAssetIds } },
          data: { status: AssetStatus.Lost },
        });
      }

      return tx.auditCycle.findUnique({
        where: { id },
        include: { records: { include: { asset: true } } },
      });
    }, { timeout: 15000 });
  }
}
