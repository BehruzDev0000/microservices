import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule } from '@nestjs/config';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { Notification } from './entities/notification.entity';
import { EventPublisherService } from '../common/event-publisher.service';
import { EmailService } from '../common/email.service';
import { SmsService } from '../common/sms.service';

@Module({
  imports: [
    SequelizeModule.forFeature([Notification]),
    ConfigModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, EventPublisherService, EmailService, SmsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
