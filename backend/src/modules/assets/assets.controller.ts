import { Controller, Get, Post, Body, Param, Query, UseGuards, Req, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { AssetsService } from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { AllocateAssetDto } from './dto/allocate-asset.dto';
import { ReturnAssetDto } from './dto/return-asset.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../common/guards/roles.guard';
import { AssetStatus, Role } from '@assetflow/shared';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { MinioService } from '../minio/minio.service';

@Controller('assets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssetsController {
  constructor(
    private assetsService: AssetsService,
    private minioService: MinioService,
  ) {}

  @Post()
  @Roles(Role.Admin, Role.AssetManager)
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'photos', maxCount: 10 },
    { name: 'documents', maxCount: 10 },
  ]))
  async registerAsset(
    @Body() dto: CreateAssetDto,
    @UploadedFiles() files: { photos?: Express.Multer.File[]; documents?: Express.Multer.File[] },
  ) {
    // Parse customFields if it was sent as a JSON string via multipart/form-data
    if (typeof dto.customFields === 'string') {
      try {
        dto.customFields = JSON.parse(dto.customFields);
      } catch (e) {
        // Fallback or leave as is
      }
    }

    const photoUrls: string[] = [];
    const documentUrls: string[] = [];

    if (files?.photos) {
      for (const file of files.photos) {
        const url = await this.minioService.uploadFile(file);
        photoUrls.push(url);
      }
    }

    if (files?.documents) {
      for (const file of files.documents) {
        const url = await this.minioService.uploadFile(file);
        documentUrls.push(url);
      }
    }

    return this.assetsService.registerAsset(dto, photoUrls, documentUrls);
  }

  @Get()
  async listAssets(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('status') status?: AssetStatus,
    @Query('location') location?: string,
    @Query('limit') limit?: number,
    @Query('cursorId') cursorId?: string,
  ) {
    return this.assetsService.listAssets(search, categoryId, status, location, limit ? Number(limit) : 10, cursorId);
  }

  @Get('transfers')
  @Roles(Role.Admin, Role.AssetManager, Role.DepartmentHead)
  async listTransfers() {
    return this.assetsService.listTransfers();
  }

  @Get(':id')
  async getAsset(@Param('id') id: string) {
    return this.assetsService.getAsset(id);
  }

  @Post(':id/allocate')
  @Roles(Role.Admin, Role.AssetManager)
  async allocateAsset(@Param('id') id: string, @Body() dto: AllocateAssetDto, @Req() req: any) {
    return this.assetsService.allocateAsset(id, dto, req.user.id);
  }

  @Post(':id/return')
  @Roles(Role.Admin, Role.AssetManager)
  async returnAsset(@Param('id') id: string, @Body() dto: ReturnAssetDto, @Req() req: any) {
    return this.assetsService.returnAsset(id, dto, req.user.id);
  }

  @Post(':id/transfer')
  async requestTransfer(@Param('id') id: string, @Body('toHolderId') toHolderId: string, @Req() req: any) {
    return this.assetsService.requestTransfer(id, toHolderId, req.user.id);
  }

  @Post('transfers/:id/approve')
  @Roles(Role.Admin, Role.AssetManager, Role.DepartmentHead)
  async approveTransfer(@Param('id') id: string, @Req() req: any) {
    return this.assetsService.handleTransfer(id, 'Approved', req.user.id);
  }

  @Post('transfers/:id/reject')
  @Roles(Role.Admin, Role.AssetManager, Role.DepartmentHead)
  async rejectTransfer(@Param('id') id: string, @Req() req: any) {
    return this.assetsService.handleTransfer(id, 'Rejected', req.user.id);
  }

  @Get(':id/history')
  async getAssetHistory(@Param('id') id: string) {
    return this.assetsService.getAssetHistory(id);
  }
}
