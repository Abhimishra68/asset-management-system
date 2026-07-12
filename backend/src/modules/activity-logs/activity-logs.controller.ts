import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ActivityLogsService } from './activity-logs.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('activity-logs')
@UseGuards(JwtAuthGuard)
export class ActivityLogsController {
  constructor(private service: ActivityLogsService) {}

  @Get()
  async list(
    @Query('actorId') actorId?: string,
    @Query('entityType') entityType?: string,
    @Query('limit') limit?: string
  ) {
    const take = limit ? parseInt(limit) : 50;
    return this.service.listLogs(actorId, entityType, take);
  }
}
