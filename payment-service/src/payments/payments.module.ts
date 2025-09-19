import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule } from '@nestjs/config';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { Payment } from './entities/payment.entity';
import { EventPublisherService } from '../common/event-publisher.service';

@Module({
  imports: [
    SequelizeModule.forFeature([Payment]),
    ConfigModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, EventPublisherService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
