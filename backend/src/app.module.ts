import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { OrgModule } from './modules/org/org.module';
import { AssetsModule } from './modules/assets/assets.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditsModule } from './modules/audits/audits.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ActivityLogsModule } from './modules/activity-logs/activity-logs.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    OrgModule,
    AssetsModule,
    BookingsModule,
    MaintenanceModule,
    NotificationsModule,
    AuditsModule,
    AnalyticsModule,
    ActivityLogsModule,
  ],
})
export class AppModule {}
