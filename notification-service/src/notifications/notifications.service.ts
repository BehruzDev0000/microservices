import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification, NotificationStatus, NotificationChannel, NotificationType } from './entities/notification.entity';
import { EventPublisherService } from '../common/event-publisher.service';
import { EmailService } from '../common/email.service';
import { SmsService } from '../common/sms.service';
import { NotificationSentEvent, NotificationFailedEvent, EventType } from '../../../shared/events';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification)
    private notificationModel: typeof Notification,
    private eventPublisher: EventPublisherService,
    private emailService: EmailService,
    private smsService: SmsService,
  ) {}

  async create(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    try {
      const notification = await this.notificationModel.create({
        userId: createNotificationDto.userId,
        type: createNotificationDto.type,
        channel: createNotificationDto.channel,
        title: createNotificationDto.title,
        message: createNotificationDto.message,
        data: createNotificationDto.data,
        recipient: createNotificationDto.recipient,
        maxRetries: createNotificationDto.maxRetries || 3,
        scheduledFor: createNotificationDto.scheduledFor ? new Date(createNotificationDto.scheduledFor) : undefined,
      } as any);

      this.logger.log(`Notification created: ${notification.id}`);

      if (!notification.scheduledFor) {
        this.processNotification(notification.id);
      }

      return notification;
    } catch (error) {
      this.logger.error('Failed to create notification', error);
      throw error;
    }
  }

  async findAll(userId?: string): Promise<Notification[]> {
    const whereClause = userId ? { userId } : {};
    return this.notificationModel.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
    });
  }

  async findOne(id: number): Promise<Notification> {
    const notification = await this.notificationModel.findByPk(id);
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    return notification;
  }

  async update(id: number, updateNotificationDto: UpdateNotificationDto): Promise<Notification> {
    const notification = await this.findOne(id);
    
    const updateData: any = { ...updateNotificationDto };
    
    if (updateData.sentAt) {
      updateData.sentAt = new Date(updateData.sentAt);
    }
    if (updateData.failedAt) {
      updateData.failedAt = new Date(updateData.failedAt);
    }
    if (updateData.scheduledFor) {
      updateData.scheduledFor = new Date(updateData.scheduledFor);
    }
    
    await notification.update(updateData);
    this.logger.log(`Notification updated: ${notification.id}`);
    
    return notification;
  }

  async remove(id: number): Promise<void> {
    const notification = await this.findOne(id);
    await notification.destroy();
    this.logger.log(`Notification deleted: ${id}`);
  }

  async processNotification(notificationId: number): Promise<Notification> {
    const notification = await this.findOne(notificationId);
    
    if (notification.status !== NotificationStatus.PENDING && notification.status !== NotificationStatus.RETRY) {
      this.logger.warn(`Cannot process notification with status: ${notification.status}`);
      return notification;
    }

    try {
      let success = false;
      
      switch (notification.channel) {
        case NotificationChannel.EMAIL:
          success = await this.sendEmailNotification(notification);
          break;
        case NotificationChannel.SMS:
          success = await this.sendSmsNotification(notification);
          break;
        case NotificationChannel.PUSH:
          success = await this.sendPushNotification(notification);
          break;
        case NotificationChannel.IN_APP:
          success = await this.sendInAppNotification(notification);
          break;
        default:
          this.logger.error(`Unsupported notification channel: ${notification.channel}`);
          success = false;
      }
      
      if (success) {
        await notification.update({
          status: NotificationStatus.SENT,
          sentAt: new Date()
        });

        const event: NotificationSentEvent = {
          id: uuidv4(),
          type: EventType.NOTIFICATION_SENT,
          timestamp: new Date(),
          source: 'notification-service',
          version: '1.0',
          data: {
            notificationId: notification.id,
            userId: notification.userId,
            type: notification.type,
            channel: notification.channel,
            sentAt: new Date()
          }
        };

        await this.eventPublisher.publish(event);
        this.logger.log(`Notification sent successfully: ${notification.id}`);
        
      } else {
        const newRetryCount = notification.retryCount + 1;
        const shouldRetry = newRetryCount < notification.maxRetries;
        
        await notification.update({
          status: shouldRetry ? NotificationStatus.RETRY : NotificationStatus.FAILED,
          retryCount: newRetryCount,
          failedAt: shouldRetry ? undefined : new Date(),
          failureReason: shouldRetry ? undefined : 'Max retries exceeded'
        });

        if (!shouldRetry) {
          const event: NotificationFailedEvent = {
            id: uuidv4(),
            type: EventType.NOTIFICATION_FAILED,
            timestamp: new Date(),
            source: 'notification-service',
            version: '1.0',
            data: {
              notificationId: notification.id,
              userId: notification.userId,
              type: notification.type,
              channel: notification.channel,
              reason: 'Max retries exceeded',
              retryCount: newRetryCount
            }
          };

          await this.eventPublisher.publish(event);
          this.logger.error(`Notification failed after ${newRetryCount} attempts: ${notification.id}`);
        } else {
          this.logger.warn(`Notification failed, scheduling retry ${newRetryCount}: ${notification.id}`);
          setTimeout(() => {
            this.processNotification(notification.id);
          }, 60000 * newRetryCount);
        }
      }
      
      return notification;
    } catch (error) {
      this.logger.error(`Notification processing failed: ${notificationId}`, error);
      
      await notification.update({
        status: NotificationStatus.FAILED,
        failedAt: new Date(),
        failureReason: error.message
      });
      
      throw error;
    }
  }

  private async sendEmailNotification(notification: Notification): Promise<boolean> {
    if (!notification.recipient) {
      this.logger.error(`No email recipient for notification: ${notification.id}`);
      return false;
    }

    return this.emailService.sendEmail({
      to: notification.recipient,
      subject: notification.title,
      text: notification.message,
      html: notification.data?.html || notification.message
    });
  }

  private async sendSmsNotification(notification: Notification): Promise<boolean> {
    if (!notification.recipient) {
      this.logger.error(`No SMS recipient for notification: ${notification.id}`);
      return false;
    }

    return this.smsService.sendSms({
      to: notification.recipient,
      message: notification.message
    });
  }

  private async sendPushNotification(notification: Notification): Promise<boolean> {
    this.logger.log(`Sending push notification: ${notification.id}`);
    await new Promise(resolve => setTimeout(resolve, 500));
    return Math.random() > 0.05;
  }

  private async sendInAppNotification(notification: Notification): Promise<boolean> {
    this.logger.log(`Sending in-app notification: ${notification.id}`);
    await new Promise(resolve => setTimeout(resolve, 100));
    return true;
  }

  async createOrderNotification(orderData: any, userEmail: string, userPhone?: string): Promise<void> {
    await this.create({
      userId: orderData.userId,
      type: NotificationType.ORDER_CONFIRMATION,
      channel: NotificationChannel.EMAIL,
      title: `Order Confirmation - ${orderData.orderId}`,
      message: `Thank you for your order! Your order ${orderData.orderId} has been confirmed.`,
      recipient: userEmail,
      data: orderData
    });

    if (userPhone) {
      await this.create({
        userId: orderData.userId,
        type: NotificationType.ORDER_CONFIRMATION,
        channel: NotificationChannel.SMS,
        title: 'Order Confirmation',
        message: `Order confirmed! Your order ${orderData.orderId} for $${orderData.totalAmount} has been received.`,
        recipient: userPhone,
        data: orderData
      });
    }
  }

  async createPaymentNotification(paymentData: any, userEmail: string, userPhone?: string, success: boolean = true): Promise<void> {
    const type = success ? NotificationType.PAYMENT_SUCCESS : NotificationType.PAYMENT_FAILED;
    const title = success ? 'Payment Successful' : 'Payment Failed';
    const message = success 
      ? `Your payment for order ${paymentData.orderId} has been processed successfully.`
      : `Your payment for order ${paymentData.orderId} could not be processed.`;

    await this.create({
      userId: paymentData.userId || 'unknown',
      type,
      channel: NotificationChannel.EMAIL,
      title,
      message,
      recipient: userEmail,
      data: paymentData
    });

    if (userPhone) {
      await this.create({
        userId: paymentData.userId || 'unknown',
        type,
        channel: NotificationChannel.SMS,
        title,
        message,
        recipient: userPhone,
        data: paymentData
      });
    }
  }

  async getNotificationsByUserId(userId: number): Promise<Notification[]> {
    return this.notificationModel.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });
  }

  async getNotificationsByStatus(status: NotificationStatus): Promise<Notification[]> {
    return this.notificationModel.findAll({
      where: { status },
      order: [['createdAt', 'DESC']],
    });
  }

  async retryFailedNotifications(): Promise<void> {
    const failedNotifications = await this.getNotificationsByStatus(NotificationStatus.RETRY);
    
    for (const notification of failedNotifications) {
      if (notification.retryCount < notification.maxRetries) {
        this.processNotification(notification.id);
      }
    }
  }
}
