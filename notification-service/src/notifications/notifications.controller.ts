import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotificationStatus } from './entities/notification.entity';
import type { OrderCreatedEvent, PaymentProcessedEvent, PaymentFailedEvent, OrderCancelledEvent, OrderUpdatedEvent } from '../../../shared/events';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get()
  findAll(@Query('userId') userId?: string) {
    return this.notificationsService.findAll(userId);
  }

  @Get('status/:status')
  findByStatus(@Param('status') status: NotificationStatus) {
    return this.notificationsService.getNotificationsByStatus(status);
  }

  @Get('user/:userId')
  findByUserId(@Param('userId') userId: string) {
    return this.notificationsService.getNotificationsByUserId(+userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.notificationsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateNotificationDto: UpdateNotificationDto) {
    return this.notificationsService.update(+id, updateNotificationDto);
  }

  @Patch(':id/process')
  processNotification(@Param('id') id: string) {
    return this.notificationsService.processNotification(+id);
  }

  @Post('retry-failed')
  retryFailedNotifications() {
    return this.notificationsService.retryFailedNotifications();
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.notificationsService.remove(+id);
  }

  @MessagePattern('order.created')
  async handleOrderCreated(@Payload() event: OrderCreatedEvent) {
    try {
      const userEmail = `user${event.data.userId}@example.com`;
      const userPhone = `+1555${event.data.userId.toString().padStart(7, '0')}`;
      
      await this.notificationsService.createOrderNotification(
        event.data,
        userEmail,
        userPhone
      );
      
      return { message: 'Order notification created successfully' };
    } catch (error) {
      console.error('Failed to handle order created event:', error);
      throw error;
    }
  }

  @MessagePattern('payment.processed')
  async handlePaymentProcessed(@Payload() event: PaymentProcessedEvent) {
    try {
      const userEmail = `user${event.data.orderId}@example.com`;
      const userPhone = `+1555${event.data.orderId.toString().padStart(7, '0')}`;
      
      await this.notificationsService.createPaymentNotification(
        {
          orderId: event.data.orderId,
          amount: event.data.amount,
          transactionId: event.data.transactionId
        },
        userEmail,
        userPhone,
        true
      );
      
      return { message: 'Payment success notification created successfully' };
    } catch (error) {
      console.error('Failed to handle payment processed event:', error);
      throw error;
    }
  }

  @MessagePattern('payment.failed')
  async handlePaymentFailed(@Payload() event: PaymentFailedEvent) {
    try {
      const userEmail = `user${event.data.orderId}@example.com`;
      const userPhone = `+1555${event.data.orderId.toString().padStart(7, '0')}`;
      
      await this.notificationsService.createPaymentNotification(
        {
          orderId: event.data.orderId,
          amount: event.data.amount,
          reason: event.data.reason
        },
        userEmail,
        userPhone,
        false
      );
      
      return { message: 'Payment failed notification created successfully' };
    } catch (error) {
      console.error('Failed to handle payment failed event:', error);
      throw error;
    }
  }

  @MessagePattern('order.cancelled')
  async handleOrderCancelled(@Payload() event: OrderCancelledEvent) {
    try {
      const userEmail = `user${event.data.orderId}@example.com`;
      const userPhone = `+1555${event.data.orderId.toString().padStart(7, '0')}`;
      
      await this.notificationsService.create({
        userId: event.data.orderId, // Mock user ID
        type: 'order_cancelled' as any,
        channel: 'email' as any,
        title: 'Order Cancelled',
        message: `Your order has been cancelled. Reason: ${event.data.reason}`,
        recipient: userEmail,
        data: event.data
      });
      
      if (userPhone) {
        await this.notificationsService.create({
          userId: event.data.orderId, // Mock user ID
          type: 'order_cancelled' as any,
          channel: 'sms' as any,
          title: 'Order Cancelled',
          message: `Your order has been cancelled. Reason: ${event.data.reason}`,
          recipient: userPhone,
          data: event.data
        });
      }
      
      return { message: 'Order cancellation notification created successfully' };
    } catch (error) {
      console.error('Failed to handle order cancelled event:', error);
      throw error;
    }
  }

  @MessagePattern('order.updated')
  async handleOrderUpdated(@Payload() event: OrderUpdatedEvent) {
    try {
      const significantStatuses = ['shipped', 'delivered', 'processing'];
      if (!significantStatuses.includes(event.data.status)) {
        return { message: 'No notification needed for this status update' };
      }
      
      const userEmail = `user${event.data.orderId}@example.com`;
      const userPhone = `+1555${event.data.orderId.toString().padStart(7, '0')}`;
      
      const statusMessages = {
        shipped: 'Your order has been shipped!',
        delivered: 'Your order has been delivered!',
        processing: 'Your order is now being processed.'
      };
      
      await this.notificationsService.create({
        userId: event.data.orderId, // Mock user ID
        type: 'order_shipped' as any,
        channel: 'email' as any,
        title: `Order ${event.data.status.charAt(0).toUpperCase() + event.data.status.slice(1)}`,
        message: statusMessages[event.data.status] || `Your order status has been updated to ${event.data.status}`,
        recipient: userEmail,
        data: event.data
      });
      
      return { message: 'Order update notification created successfully' };
    } catch (error) {
      console.error('Failed to handle order updated event:', error);
      throw error;
    }
  }
}
