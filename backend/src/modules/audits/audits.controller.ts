import { Controller, Post, Get, Patch, Body, Param, Req, UseGuards } from '@nestjs/common';
import { AuditsService } from './audits.service';
import { CreateAuditCycleDto } from './dto/create-audit-cycle.dto';
import { AssignAuditorsDto } from './dto/assign-auditors.dto';
import { UpdateAuditRecordDto } from './dto/update-audit-record.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../common/guards/roles.guard';
import { Role } from '@assetflow/shared';

@Controller('audit-cycles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditsController {
  constructor(private service: AuditsService) {}

  @Post()
  @Roles(Role.Admin)
  async create(@Body() dto: CreateAuditCycleDto) {
    return this.service.createCycle(dto);
  }

  @Get()
  async list() {
    return this.service.listCycles();
  }

  @Get(':id')
  async details(@Param('id') id: string) {
    return this.service.getCycleDetails(id);
  }

  @Post(':id/assign-auditors')
  @Roles(Role.Admin)
  async assign(@Param('id') id: string, @Body() dto: AssignAuditorsDto) {
    return this.service.assignAuditors(id, dto);
  }

  @Patch('records/:recordId')
  async updateRecord(
    @Param('recordId') recordId: string,
    @Body() dto: UpdateAuditRecordDto,
    @Req() req: any
  ) {
    return this.service.updateRecord(recordId, dto, req.user.userId);
  }

  @Get(':id/discrepancy-report')
  async discrepancyReport(@Param('id') id: string) {
    return this.service.getDiscrepancyReport(id);
  }

  @Post(':id/close')
  @Roles(Role.Admin)
  async close(@Param('id') id: string) {
    return this.service.closeCycle(id);
  }
}
