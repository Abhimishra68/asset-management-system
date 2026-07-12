import { Controller, Get, Post, Param, Req, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private service: NotificationsService) {}

  @Get()
  async getMyNotifications(@Req() req: any) {
    return this.service.getNotifications(req.user.userId);
  }

  @Post(':id/read')
  async read(@Param('id') id: string, @Req() req: any) {
    return this.service.markAsRead(id, req.user.userId);
  }
}
