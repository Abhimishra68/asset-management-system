import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { AssignTechnicianDto } from './dto/assign-technician.dto';
import { MaintenanceStatus, AssetStatus } from '@assetflow/shared';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  // Allowed transitions map
  private readonly allowedTransitions: Record<MaintenanceStatus, MaintenanceStatus[]> = {
    [MaintenanceStatus.Pending]: [MaintenanceStatus.Approved, MaintenanceStatus.Rejected],
    [MaintenanceStatus.Approved]: [MaintenanceStatus.TechnicianAssigned],
    [MaintenanceStatus.Rejected]: [],
    [MaintenanceStatus.TechnicianAssigned]: [MaintenanceStatus.InProgress],
    [MaintenanceStatus.InProgress]: [MaintenanceStatus.Resolved],
    [MaintenanceStatus.Resolved]: [],
  };

  private validateTransition(current: any, target: MaintenanceStatus) {
    if (current === target) return;
    const allowed = this.allowedTransitions[current as MaintenanceStatus];
    if (!allowed || !allowed.includes(target)) {
      throw new ConflictException(`Invalid status transition from ${current} to ${target}`);
    }
  }

  /**
   * Raise a new maintenance request
   */
  async createRequest(dto: CreateMaintenanceDto, raiserId: string, photoUrl?: string) {
    const asset = await this.prisma.asset.findUnique({
      where: { id: dto.assetId },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found`);
    }

    if (asset.status === AssetStatus.Retired || asset.status === AssetStatus.Disposed) {
      throw new BadRequestException('Retired or disposed assets cannot undergo maintenance.');
    }

    return this.prisma.maintenanceRequest.create({
      data: {
        assetId: dto.assetId,
        raisedById: raiserId,
        issueDescription: dto.issueDescription,
        priority: dto.priority,
        photoUrl: photoUrl || null,
        status: MaintenanceStatus.Pending,
      },
      include: { asset: true },
    });
  }

  /**
   * List all maintenance requests
   */
  async listRequests() {
    return this.prisma.maintenanceRequest.findMany({
      include: { asset: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Approve a maintenance request (AssetManager only)
   * Flips asset status to UnderMaintenance in a row-locked transaction
   */
  async approveRequest(id: string, approvedBy: string) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.maintenanceRequest.findUnique({
        where: { id },
      });

      if (!request) {
        throw new NotFoundException('Maintenance request not found');
      }

      this.validateTransition(request.status, MaintenanceStatus.Approved);

      // Lock asset to change status to UnderMaintenance
      const lockedAssets: any[] = await tx.$queryRaw`SELECT * FROM "Asset" WHERE id = ${request.assetId} FOR UPDATE`;
      const asset = lockedAssets[0];

      if (!asset) {
        throw new NotFoundException('Asset not found');
      }

      if (asset.status !== AssetStatus.Available && asset.status !== AssetStatus.Allocated && asset.status !== AssetStatus.Reserved) {
        throw new ConflictException(`Cannot put asset under maintenance when status is ${asset.status}`);
      }

      // Update asset status
      await tx.asset.update({
        where: { id: asset.id },
        data: { status: AssetStatus.UnderMaintenance },
      });

      // Update request status
      return tx.maintenanceRequest.update({
        where: { id },
        data: {
          status: MaintenanceStatus.Approved,
          approvedById: approvedBy,
        },
        include: { asset: true },
      });
    }, { timeout: 15000 });
  }

  /**
   * Reject a maintenance request (AssetManager only)
   */
  async rejectRequest(id: string, approvedBy: string) {
    const request = await this.prisma.maintenanceRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException('Maintenance request not found');
    }

    this.validateTransition(request.status, MaintenanceStatus.Rejected);

    return this.prisma.maintenanceRequest.update({
      where: { id },
      data: {
        status: MaintenanceStatus.Rejected,
        approvedById: approvedBy,
      },
      include: { asset: true },
    });
  }

  /**
   * Assign a technician to an approved request
   */
  async assignTechnician(id: string, dto: AssignTechnicianDto) {
    const request = await this.prisma.maintenanceRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException('Maintenance request not found');
    }

    this.validateTransition(request.status, MaintenanceStatus.TechnicianAssigned);

    return this.prisma.maintenanceRequest.update({
      where: { id },
      data: {
        status: MaintenanceStatus.TechnicianAssigned,
        technicianAssignedId: dto.technicianAssignedId,
      },
      include: { asset: true },
    });
  }

  /**
   * Mark work in progress
   */
  async startProgress(id: string) {
    const request = await this.prisma.maintenanceRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException('Maintenance request not found');
    }

    this.validateTransition(request.status, MaintenanceStatus.InProgress);

    return this.prisma.maintenanceRequest.update({
      where: { id },
      data: { status: MaintenanceStatus.InProgress },
      include: { asset: true },
    });
  }

  /**
   * Resolve a maintenance request
   * Reverts asset status to Available in a row-locked transaction
   */
  async resolveRequest(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.maintenanceRequest.findUnique({
        where: { id },
      });

      if (!request) {
        throw new NotFoundException('Maintenance request not found');
      }

      this.validateTransition(request.status, MaintenanceStatus.Resolved);

      // Lock asset to revert status to Available
      const lockedAssets: any[] = await tx.$queryRaw`SELECT * FROM "Asset" WHERE id = ${request.assetId} FOR UPDATE`;
      const asset = lockedAssets[0];

      if (!asset) {
        throw new NotFoundException('Asset not found');
      }

      // Revert asset status
      await tx.asset.update({
        where: { id: asset.id },
        data: { status: AssetStatus.Available },
      });

      // Update request status
      return tx.maintenanceRequest.update({
        where: { id },
        data: { status: MaintenanceStatus.Resolved },
        include: { asset: true },
      });
    }, { timeout: 15000 });
  }

  /**
   * Get maintenance logs history for a specific asset
   */
  async getAssetMaintenanceHistory(assetId: string) {
    return this.prisma.maintenanceRequest.findMany({
      where: { assetId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
