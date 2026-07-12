import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AllocateAssetDto } from './dto/allocate-asset.dto';
import { ReturnAssetDto } from './dto/return-asset.dto';
import { AssetStatus, AllocationStatus, TransferStatus, Role } from '@assetflow/shared';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AssetsService {
  constructor(private prisma: PrismaService) {}

  // Allowed transitions state machine map
  private readonly allowedTransitions: Record<AssetStatus, AssetStatus[]> = {
    [AssetStatus.Available]: [AssetStatus.Allocated, AssetStatus.Reserved, AssetStatus.UnderMaintenance, AssetStatus.Retired],
    [AssetStatus.Allocated]: [AssetStatus.Available, AssetStatus.UnderMaintenance],
    [AssetStatus.Reserved]: [AssetStatus.Available, AssetStatus.Allocated],
    [AssetStatus.UnderMaintenance]: [AssetStatus.Available, AssetStatus.Lost, AssetStatus.Retired],
    [AssetStatus.Lost]: [AssetStatus.Retired],
    [AssetStatus.Retired]: [AssetStatus.Disposed],
    [AssetStatus.Disposed]: [],
  };

  /**
   * Validate and transition asset status
   */
  private validateTransition(current: AssetStatus, target: AssetStatus) {
    if (current === target) return;
    const allowed = this.allowedTransitions[current];
    if (!allowed || !allowed.includes(target)) {
      throw new ConflictException(`Invalid status transition from ${current} to ${target}`);
    }
  }

  /**
   * Register a new asset with auto-tagging and custom fields validation
   */
  async registerAsset(dto: CreateAssetDto, photoUrls: string[] = [], documentUrls: string[] = []) {
    // 1. Validate category existence
    const category = await this.prisma.assetCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new NotFoundException(`Asset category with ID ${dto.categoryId} not found`);
    }

    // 2. Validate custom fields schema if present
    if (category.customFields && dto.customFields) {
      const schema = category.customFields as any[];
      for (const field of schema) {
        if (field.required && dto.customFields[field.name] === undefined) {
          throw new BadRequestException(`Missing required custom field: ${field.name}`);
        }
      }
    }

    // 3. Generate unique asset tag in race-safe way
    const assetTag = await this.prisma.getNextAssetTag();

    // 4. Create the asset
    return this.prisma.asset.create({
      data: {
        assetTag,
        name: dto.name,
        categoryId: dto.categoryId,
        serialNumber: dto.serialNumber,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : null,
        acquisitionCost: dto.acquisitionCost,
        condition: dto.condition || 'New',
        location: dto.location,
        photoUrls,
        documentUrls,
        isBookable: dto.isBookable || false,
        status: AssetStatus.Available,
      },
      include: { category: true },
    });
  }

  /**
   * Fuzzy Search & Paginated cursor list of assets
   */
  async listAssets(search?: string, categoryId?: string, status?: AssetStatus, location?: string, limit = 10, cursorId?: string) {
    const where: any = {};

    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;
    if (location) where.location = { contains: location, mode: 'insensitive' };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { assetTag: { contains: search, mode: 'insensitive' } },
        { serialNumber: { contains: search, mode: 'insensitive' } },
      ];
    }

    const take = limit + 1;
    const queryOptions: any = {
      where,
      take,
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    };

    if (cursorId) {
      queryOptions.cursor = { id: cursorId };
      queryOptions.skip = 1; // Skip the cursor element itself
    }

    const assets = await this.prisma.asset.findMany(queryOptions);

    let nextCursor: string | undefined = undefined;
    if (assets.length > limit) {
      const nextItem = assets.pop();
      nextCursor = nextItem?.id;
    }

    return {
      data: assets,
      nextCursor,
    };
  }

  /**
   * Get single asset by ID
   */
  async getAsset(id: string) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!asset) throw new NotFoundException(`Asset not found`);
    return asset;
  }

  /**
   * Race-safe Asset Allocation using SELECT FOR UPDATE
   */
  async allocateAsset(id: string, dto: AllocateAssetDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Fetch asset with row lock to prevent race conditions
      const lockedAssets: any[] = await tx.$queryRaw`SELECT * FROM "Asset" WHERE id = ${id} FOR UPDATE`;
      const asset = lockedAssets[0];

      if (!asset) {
        throw new NotFoundException(`Asset not found`);
      }

      // 2. If already allocated/taken, reject with 409 and prompt transfer
      if (asset.status !== AssetStatus.Available) {
        // Find current holder
        const activeAllocation = await tx.allocation.findFirst({
          where: { assetId: id, status: AllocationStatus.Active },
        });

        throw new ConflictException({
          conflict: true,
          currentHolder: activeAllocation ? activeAllocation.holderId : 'unknown',
          suggestedAction: 'transfer_request',
          message: `Asset is currently ${asset.status.toLowerCase()} and cannot be allocated.`,
        });
      }

      // 3. Create allocation record
      const allocation = await tx.allocation.create({
        data: {
          assetId: id,
          holderType: dto.holderType,
          holderId: dto.holderId,
          expectedReturnDate: dto.expectedReturnDate ? new Date(dto.expectedReturnDate) : null,
          status: AllocationStatus.Active,
        },
      });

      // 4. Update asset status
      await tx.asset.update({
        where: { id },
        data: { status: AssetStatus.Allocated },
      });

      // 5. Log activity
      await tx.activityLog.create({
        data: {
          actorId,
          action: 'ALLOCATE',
          entityType: 'Asset',
          entityId: id,
          metadata: { allocationId: allocation.id, holderId: dto.holderId },
        },
      });

      return allocation;
    }, { timeout: 15000 });
  }

  /**
   * Asset Return flow
   */
  async returnAsset(id: string, dto: ReturnAssetDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({ where: { id } });
      if (!asset) throw new NotFoundException(`Asset not found`);

      if (asset.status !== AssetStatus.Allocated) {
        throw new ConflictException(`Asset is not currently allocated`);
      }

      // Find active allocation
      const activeAllocation = await tx.allocation.findFirst({
        where: { assetId: id, status: AllocationStatus.Active },
      });

      if (activeAllocation) {
        await tx.allocation.update({
          where: { id: activeAllocation.id },
          data: {
            status: AllocationStatus.Returned,
            returnedAt: new Date(),
            conditionCheckinNotes: dto.conditionCheckinNotes,
          },
        });
      }

      // Reset asset to Available
      await tx.asset.update({
        where: { id },
        data: { status: AssetStatus.Available },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          actorId,
          action: 'RETURN',
          entityType: 'Asset',
          entityId: id,
          metadata: { conditionCheckinNotes: dto.conditionCheckinNotes },
        },
      });

      return { success: true };
    }, { timeout: 15000 });
  }

  /**
   * Transfer Request Creation
   */
  async requestTransfer(assetId: string, toHolderId: string, actorId: string) {
    const asset = await this.prisma.asset.findUnique({ where: { id: assetId } });
    if (!asset) throw new NotFoundException(`Asset not found`);

    if (asset.status !== AssetStatus.Allocated) {
      throw new ConflictException('Asset must be allocated to request a transfer');
    }

    const activeAllocation = await this.prisma.allocation.findFirst({
      where: { assetId, status: AllocationStatus.Active },
    });

    if (!activeAllocation) {
      throw new ConflictException('No active allocation found for this asset');
    }

    // Create Transfer Request
    return this.prisma.transferRequest.create({
      data: {
        assetId,
        fromHolderId: activeAllocation.holderId,
        toHolderId,
        requestedBy: actorId,
        status: TransferStatus.Requested,
      },
    });
  }

  /**
   * Approve or Reject Transfer Request
   */
  async handleTransfer(requestId: string, status: 'Approved' | 'Rejected', actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.transferRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) throw new NotFoundException('Transfer request not found');
      if (request.status !== TransferStatus.Requested) {
        throw new ConflictException('Transfer request is already resolved');
      }

      if (status === 'Rejected') {
        return tx.transferRequest.update({
          where: { id: requestId },
          data: { status: TransferStatus.Rejected, approvedBy: actorId },
        });
      }

      // If Approved, swap allocation atomically
      // 1. Close current active allocation
      const activeAllocation = await tx.allocation.findFirst({
        where: { assetId: request.assetId, status: AllocationStatus.Active },
      });

      if (activeAllocation) {
        await tx.allocation.update({
          where: { id: activeAllocation.id },
          data: {
            status: AllocationStatus.Returned,
            returnedAt: new Date(),
            conditionCheckinNotes: `Transferred directly to user ${request.toHolderId}`,
          },
        });
      }

      // 2. Create new active allocation
      const newAllocation = await tx.allocation.create({
        data: {
          assetId: request.assetId,
          holderType: 'Employee', // Assuming direct employee transfer
          holderId: request.toHolderId,
          status: AllocationStatus.Active,
        },
      });

      // 3. Update Transfer Request to Completed
      const completedRequest = await tx.transferRequest.update({
        where: { id: requestId },
        data: { status: TransferStatus.Completed, approvedBy: actorId },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          actorId,
          action: 'TRANSFER_COMPLETE',
          entityType: 'Asset',
          entityId: request.assetId,
          metadata: { requestId, fromHolderId: request.fromHolderId, toHolderId: request.toHolderId },
        },
      });

      return completedRequest;
    }, { timeout: 15000 });
  }

  /**
   * Get merged history timeline of the asset
   */
  async getAssetHistory(id: string) {
    const allocations = await this.prisma.allocation.findMany({
      where: { assetId: id },
      orderBy: { allocatedAt: 'desc' },
    });

    const maintenanceRequests = await this.prisma.maintenanceRequest.findMany({
      where: { assetId: id },
      orderBy: { createdAt: 'desc' },
    });

    // Merge and sort by timestamp
    const history = [
      ...allocations.map((a) => ({
        type: 'allocation',
        id: a.id,
        timestamp: a.allocatedAt,
        details: `Allocated to ${a.holderType} ${a.holderId}`,
        status: a.status,
        notes: a.conditionCheckinNotes,
        returnedAt: a.returnedAt,
      })),
      ...maintenanceRequests.map((m) => ({
        type: 'maintenance',
        id: m.id,
        timestamp: m.createdAt,
        details: `Maintenance requested: ${m.issueDescription}`,
        status: m.status,
        priority: m.priority,
      })),
    ];

    return history.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * List all transfer requests with resolved asset and employee details
   */
  async listTransfers() {
    const transfers = await this.prisma.transferRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const assetIds = transfers.map(t => t.assetId);
    const employeeIds = Array.from(new Set(
      transfers.flatMap(t => [t.fromHolderId, t.toHolderId, t.requestedBy])
    ));

    const [assets, employees] = await Promise.all([
      this.prisma.asset.findMany({
        where: { id: { in: assetIds } },
        select: { id: true, name: true, assetTag: true }
      }),
      this.prisma.employee.findMany({
        where: { id: { in: employeeIds } },
        select: { id: true, name: true, email: true }
      })
    ]);

    const assetMap = new Map(assets.map(a => [a.id, a]));
    const employeeMap = new Map(employees.map(e => [e.id, e]));

    return transfers.map(t => ({
      ...t,
      asset: assetMap.get(t.assetId) || null,
      fromHolder: employeeMap.get(t.fromHolderId) || null,
      toHolder: employeeMap.get(t.toHolderId) || null,
      requestedByUser: employeeMap.get(t.requestedBy) || null,
    }));
  }

  /**
   * Automated cron job to mark active allocations past expected return date as Overdue
   */
  @Cron('0 */15 * * * *')
  async checkOverdueAllocations() {
    try {
      console.log('Running automated check for overdue allocations...');
      const now = new Date();

      const overdueAllocations = await this.prisma.allocation.findMany({
        where: {
          status: AllocationStatus.Active,
          expectedReturnDate: { lt: now },
        },
      });

      if (overdueAllocations.length === 0) {
        return;
      }

      // Update their status to Overdue
      const ids = overdueAllocations.map((a) => a.id);
      await this.prisma.allocation.updateMany({
        where: { id: { in: ids } },
        data: { status: AllocationStatus.Overdue },
      });

      // Create notifications for holders
      for (const alloc of overdueAllocations) {
        await this.prisma.notification.create({
          data: {
            recipientId: alloc.holderId,
            type: 'OVERDUE_RETURN_ALERT',
            message: `Your allocation for asset ID ${alloc.assetId} is overdue. Expected return date was ${alloc.expectedReturnDate?.toDateString()}.`,
          },
        });
      }

      console.log(`Updated ${overdueAllocations.length} allocations to OVERDUE.`);
    } catch (err) {
      console.warn('Unable to check overdue allocations (Database offline).');
    }
  }
}
