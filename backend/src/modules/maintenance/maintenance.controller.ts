import { Controller, Post, Get, Put, Body, Param, UseGuards, Req, UseInterceptors, UploadedFile } from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { AssignTechnicianDto } from './dto/assign-technician.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../common/guards/roles.guard';
import { Role } from '@assetflow/shared';
import { FileInterceptor } from '@nestjs/platform-express';
import { MinioService } from '../minio/minio.service';

@Controller('maintenance-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaintenanceController {
  constructor(
    private maintenanceService: MaintenanceService,
    private minioService: MinioService
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('photo'))
  async create(
    @Body() dto: CreateMaintenanceDto,
    @Req() req: any,
    @UploadedFile() file?: Express.Multer.File
  ) {
    let photoUrl: string | undefined = undefined;
    if (file) {
      photoUrl = await this.minioService.uploadFile(file);
    }
    return this.maintenanceService.createRequest(dto, req.user.userId, photoUrl);
  }

  @Get()
  async list() {
    return this.maintenanceService.listRequests();
  }

  @Post(':id/approve')
  @Roles(Role.Admin, Role.AssetManager)
  async approve(@Param('id') id: string, @Req() req: any) {
    return this.maintenanceService.approveRequest(id, req.user.userId);
  }

  @Post(':id/reject')
  @Roles(Role.Admin, Role.AssetManager)
  async reject(@Param('id') id: string, @Req() req: any) {
    return this.maintenanceService.rejectRequest(id, req.user.userId);
  }

  @Post(':id/assign')
  @Roles(Role.Admin, Role.AssetManager)
  async assign(@Param('id') id: string, @Body() dto: AssignTechnicianDto) {
    return this.maintenanceService.assignTechnician(id, dto);
  }

  @Post(':id/start')
  async start(@Param('id') id: string) {
    return this.maintenanceService.startProgress(id);
  }

  @Post(':id/resolve')
  async resolve(@Param('id') id: string) {
    return this.maintenanceService.resolveRequest(id);
  }
}
