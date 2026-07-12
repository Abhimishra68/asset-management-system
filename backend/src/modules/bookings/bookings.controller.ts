import { Controller, Post, Get, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  async create(@Body() dto: CreateBookingDto, @Req() req: any) {
    return this.bookingsService.createBooking(dto, req.user.userId);
  }

  @Get('resource/:assetId/calendar')
  async getCalendar(
    @Param('assetId') assetId: string,
    @Query('start') start?: string,
    @Query('end') end?: string
  ) {
    return this.bookingsService.getCalendarBookings(assetId, start, end);
  }

  @Get('my')
  async getMyBookings(@Req() req: any) {
    return this.bookingsService.getMyBookings(req.user.userId);
  }

  @Post(':id/cancel')
  async cancel(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.cancelBooking(id, req.user.userId);
  }
}
