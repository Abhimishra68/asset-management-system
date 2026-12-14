import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AssetStatus, BookingStatus } from '@assetflow/shared';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prismaMock: {
    asset: { findUnique: jest.Mock };
    booking: {
      findFirst: jest.Mock;
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      asset: { findUnique: jest.fn() },
      booking: {
        findFirst: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new BookingsService(prismaMock as unknown as PrismaService);
  });

  describe('createBooking', () => {
    const startTime = '2027-01-10T10:00:00.000Z';
    const endTime = '2027-01-10T12:00:00.000Z';

    it('rejects inverted or zero-length booking windows', async () => {
      await expect(
        service.createBooking(
          { resourceAssetId: 'asset-1', startTime: endTime, endTime: startTime },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when asset does not exist', async () => {
      prismaMock.asset.findUnique.mockResolvedValue(null);

      await expect(
        service.createBooking({ resourceAssetId: 'missing', startTime, endTime }, 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects non-bookable or retired assets', async () => {
      prismaMock.asset.findUnique.mockResolvedValue({
        id: 'asset-1',
        isBookable: false,
        status: AssetStatus.Available,
      });

      await expect(
        service.createBooking({ resourceAssetId: 'asset-1', startTime, endTime }, 'user-1'),
      ).rejects.toThrow(BadRequestException);

      prismaMock.asset.findUnique.mockResolvedValue({
        id: 'asset-2',
        isBookable: true,
        status: AssetStatus.Retired,
      });

      await expect(
        service.createBooking({ resourceAssetId: 'asset-2', startTime, endTime }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException when booking overlaps an active reservation', async () => {
      prismaMock.asset.findUnique.mockResolvedValue({
        id: 'asset-1',
        isBookable: true,
        status: AssetStatus.Available,
      });
      prismaMock.booking.findFirst.mockResolvedValue({
        id: 'booking-existing',
        startTime: new Date(startTime),
        endTime: new Date(endTime),
      });

      await expect(
        service.createBooking({ resourceAssetId: 'asset-1', startTime, endTime }, 'user-1'),
      ).rejects.toThrow(ConflictException);
    });

    it('creates an Upcoming booking when slot is available', async () => {
      prismaMock.asset.findUnique.mockResolvedValue({
        id: 'asset-1',
        isBookable: true,
        status: AssetStatus.Available,
      });
      prismaMock.booking.findFirst.mockResolvedValue(null);
      prismaMock.booking.create.mockResolvedValue({
        id: 'booking-new',
        resourceAssetId: 'asset-1',
        bookedById: 'user-1',
        status: BookingStatus.Upcoming,
      });

      const created = await service.createBooking(
        { resourceAssetId: 'asset-1', startTime, endTime },
        'user-1',
      );

      expect(created.id).toBe('booking-new');
      expect(created.status).toBe(BookingStatus.Upcoming);
    });
  });

  describe('cancelBooking', () => {
    it('prevents non-owners and non-upcoming bookings from cancelling', async () => {
      prismaMock.booking.findUnique.mockResolvedValue({
        id: 'b-1',
        bookedById: 'owner-1',
        status: BookingStatus.Upcoming,
      });

      await expect(service.cancelBooking('b-1', 'other-user')).rejects.toThrow(BadRequestException);

      prismaMock.booking.findUnique.mockResolvedValue({
        id: 'b-2',
        bookedById: 'owner-1',
        status: BookingStatus.Completed,
      });

      await expect(service.cancelBooking('b-2', 'owner-1')).rejects.toThrow(BadRequestException);
    });

    it('cancels an upcoming booking owned by the caller', async () => {
      prismaMock.booking.findUnique.mockResolvedValue({
        id: 'b-1',
        bookedById: 'owner-1',
        status: BookingStatus.Upcoming,
      });
      prismaMock.booking.update.mockResolvedValue({
        id: 'b-1',
        status: BookingStatus.Cancelled,
      });

      const updated = await service.cancelBooking('b-1', 'owner-1');
      expect(updated.status).toBe(BookingStatus.Cancelled);
    });
  });
});
