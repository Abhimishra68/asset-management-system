import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingStatus, AssetStatus } from '@assetflow/shared';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a resource booking with overlap pre-checking and DB constraint safety fallback
   */
  async createBooking(dto: CreateBookingDto, userId: string) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (start >= end) {
      throw new BadRequestException('Start time must be before end time.');
    }

    // 1. Verify asset exists and is bookable
    const asset = await this.prisma.asset.findUnique({
      where: { id: dto.resourceAssetId },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found`);
    }

    if (!asset.isBookable) {
      throw new BadRequestException('This asset is not marked as a bookable resource.');
    }

    if (asset.status === AssetStatus.Retired || asset.status === AssetStatus.Disposed) {
      throw new BadRequestException('Retired or disposed assets cannot be booked.');
    }

    // 2. Query for overlapping active bookings (Fast-path overlap check)
    const overlap = await this.prisma.booking.findFirst({
      where: {
        resourceAssetId: dto.resourceAssetId,
        status: { in: [BookingStatus.Upcoming, BookingStatus.Ongoing] },
        startTime: { lt: end },
        endTime: { gt: start },
      },
    });

    if (overlap) {
      throw new ConflictException({
        message: `Booking slot overlaps with an existing reservation.`,
        conflict: true,
        conflictingRange: { start: overlap.startTime, end: overlap.endTime },
      });
    }

    // 3. Insert new booking. Database EXCLUDE constraint guarantees overlap safety.
    try {
      return await this.prisma.booking.create({
        data: {
          resourceAssetId: dto.resourceAssetId,
          bookedById: userId,
          startTime: start,
          endTime: end,
          status: BookingStatus.Upcoming,
        },
        include: { asset: true },
      });
    } catch (e: any) {
      // Catch exclusion constraint error (P2010 or P2002)
      throw new ConflictException({
        message: 'Database exclusion constraint violation: Booking overlaps with another slot.',
        conflict: true,
      });
    }
  }

  /**
   * Get all bookings for a specific resource asset in a date range (for Calendar view)
   */
  async getCalendarBookings(assetId: string, start?: string, end?: string) {
    const where: any = { resourceAssetId: assetId };
    
    if (start && end) {
      where.startTime = { lt: new Date(end) };
      where.endTime = { gt: new Date(start) };
    }

    return this.prisma.booking.findMany({
      where,
      orderBy: { startTime: 'asc' },
    });
  }

  /**
   * Get all bookings belonging to the active user
   */
  async getMyBookings(userId: string) {
    return this.prisma.booking.findMany({
      where: { bookedById: userId },
      include: { asset: true },
      orderBy: { startTime: 'desc' },
    });
  }

  /**
   * Cancel an upcoming booking
   */
  async cancelBooking(id: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.bookedById !== userId) {
      throw new BadRequestException('You are not authorized to cancel this booking.');
    }

    if (booking.status !== BookingStatus.Upcoming) {
      throw new BadRequestException('Only upcoming bookings can be cancelled.');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.Cancelled },
    });
  }

  /**
   * Background cron job checking and rotating booking statuses: Upcoming -> Ongoing -> Completed
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleBookingStatusRotations() {
    try {
      const now = new Date();

      // 1. Transition Upcoming -> Ongoing
      await this.prisma.booking.updateMany({
        where: {
          status: BookingStatus.Upcoming,
          startTime: { lte: now },
          endTime: { gt: now },
        },
        data: { status: BookingStatus.Ongoing },
      });

      // 2. Transition Ongoing -> Completed
      await this.prisma.booking.updateMany({
        where: {
          status: BookingStatus.Ongoing,
          endTime: { lte: now },
        },
        data: { status: BookingStatus.Completed },
      });
    } catch (err) {
      // Gracefully log database offline warnings
      console.warn('Unable to handle booking status rotations (Database offline).');
    }
  }

  /**
   * Background cron job checking for upcoming bookings in 30 minutes and sending notification alerts
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async dispatchBookingReminders() {
    try {
      const now = new Date();
      const reminderTime = new Date(now.getTime() + 30 * 60 * 1000);

      // Find all upcoming bookings starting in next 30 mins that haven't been reminded yet
      const bookings = await this.prisma.booking.findMany({
        where: {
          status: BookingStatus.Upcoming,
          startTime: { lte: reminderTime, gt: now },
        },
        include: { asset: true },
      });

      for (const b of bookings) {
        // Prevent duplicate notifications by checking if one exists
        const exists = await this.prisma.notification.findFirst({
          where: {
            recipientId: b.bookedById,
            type: 'BookingReminder',
            message: { contains: b.id },
          },
        });

        if (!exists) {
          await this.prisma.notification.create({
            data: {
              recipientId: b.bookedById,
              type: 'BookingReminder',
              message: `Your booking for ${b.asset.name} is starting in less than 30 minutes! (Ref: ${b.id})`,
            },
          });
        }
      }
    } catch (err) {
      console.warn('Unable to dispatch booking reminders (Database offline).');
    }
  }
}
