import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private gateway: NotificationsGateway
  ) {}

  /**
   * Create a notification record and emit in real-time
   */
  async createNotification(recipientId: string, type: string, message: string) {
    const notification = await this.prisma.notification.create({
      data: {
        recipientId,
        type,
        message,
        isRead: false,
      },
    });

    // Push real-time event to socket
    this.gateway.emitToUser(recipientId, 'notification', notification);

    return notification;
  }

  /**
   * Get all active notifications for a user
   */
  async getNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, recipientId: userId },
      data: { isRead: true },
    });
  }
}
