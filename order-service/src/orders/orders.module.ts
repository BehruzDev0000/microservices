import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule } from '@nestjs/config';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from './entities/order.entity';
import { EventPublisherService } from '../common/event-publisher.service';

@Module({
  imports: [
    SequelizeModule.forFeature([Order]),
    ConfigModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService, EventPublisherService],
  exports: [OrdersService],
})
export class OrdersModule {}
