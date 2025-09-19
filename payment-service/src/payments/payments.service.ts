import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';
import { EventPublisherService } from '../common/event-publisher.service';
import { PaymentInitiatedEvent, PaymentProcessedEvent, PaymentFailedEvent, PaymentRefundedEvent, EventType } from '../../../shared/events';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectModel(Payment)
    private paymentModel: typeof Payment,
    private eventPublisher: EventPublisherService,
  ) {}

  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    try {
      const payment = await this.paymentModel.create({
        orderId: createPaymentDto.orderId,
        userId: createPaymentDto.userId,
        amount: createPaymentDto.amount,
        currency: createPaymentDto.currency || 'USD',
        paymentMethod: createPaymentDto.paymentMethod,
        status: PaymentStatus.PENDING,
        paymentDetails: createPaymentDto.paymentDetails,
      } as any);

      const event: PaymentInitiatedEvent = {
        id: uuidv4(),
        type: EventType.PAYMENT_INITIATED,
        timestamp: new Date(),
        source: 'payment-service',
        version: '1.0',
        data: {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          currency: payment.currency,
          paymentMethod: payment.paymentMethod
        }
      };

      await this.eventPublisher.publish(event);
      this.logger.log(`Payment initiated: ${payment.id}`);

      this.processPayment(payment.id);

      return payment;
    } catch (error) {
      this.logger.error('Failed to create payment', error);
      throw new BadRequestException('Failed to create payment');
    }
  }

  async findAll(userId?: string): Promise<Payment[]> {
    const whereClause = userId ? { userId } : {};
    return this.paymentModel.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
    });
  }

  async findOne(id: number): Promise<Payment> {
    const payment = await this.paymentModel.findByPk(id);
    if (!payment) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }
    return payment;
  }

  async update(id: number, updatePaymentDto: UpdatePaymentDto): Promise<Payment> {
    const payment = await this.findOne(id);
    
    const updateData: any = { ...updatePaymentDto };
    
    if (updateData.processedAt) {
      updateData.processedAt = new Date(updateData.processedAt);
    }
    if (updateData.failedAt) {
      updateData.failedAt = new Date(updateData.failedAt);
    }
    if (updateData.refundedAt) {
      updateData.refundedAt = new Date(updateData.refundedAt);
    }
    
    await payment.update(updateData);
    this.logger.log(`Payment updated: ${payment.id}`);
    
    return payment;
  }

  async remove(id: number): Promise<void> {
    const payment = await this.findOne(id);
    await payment.destroy();
    this.logger.log(`Payment deleted: ${id}`);
  }

  async processPayment(paymentId: number): Promise<Payment> {
    const payment = await this.findOne(paymentId);
    
    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(`Cannot process payment with status: ${payment.status}`);
    }

    try {
      await payment.update({ status: PaymentStatus.PROCESSING });
      
      const isSuccessful = await this.simulatePaymentGateway(payment);
      
      if (isSuccessful) {
        const transactionId = uuidv4();
        await payment.update({
          status: PaymentStatus.COMPLETED,
          transactionId,
          processedAt: new Date(),
          gatewayReference: `gw_${transactionId.substring(0, 8)}`
        });

        const event: PaymentProcessedEvent = {
          id: uuidv4(),
          type: EventType.PAYMENT_PROCESSED,
          timestamp: new Date(),
          source: 'payment-service',
          version: '1.0',
          data: {
            paymentId: payment.id,
            orderId: payment.orderId,
            amount: payment.amount,
            transactionId,
            processedAt: new Date()
          }
        };

        await this.eventPublisher.publish(event);
        this.logger.log(`Payment processed successfully: ${payment.id}`);
        
      } else {
        const failureReason = 'Payment declined by gateway';
        await payment.update({
          status: PaymentStatus.FAILED,
          failureReason,
          failedAt: new Date()
        });

        const event: PaymentFailedEvent = {
          id: uuidv4(),
          type: EventType.PAYMENT_FAILED,
          timestamp: new Date(),
          source: 'payment-service',
          version: '1.0',
          data: {
            paymentId: payment.id,
            orderId: payment.orderId,
            amount: payment.amount,
            reason: failureReason,
            errorCode: 'PAYMENT_DECLINED'
          }
        };

        await this.eventPublisher.publish(event);
        this.logger.log(`Payment failed: ${payment.id}, reason: ${failureReason}`);
      }
      
      return payment;
    } catch (error) {
      this.logger.error(`Payment processing failed: ${paymentId}`, error);
      
      await payment.update({
        status: PaymentStatus.FAILED,
        failureReason: 'Payment processing error',
        failedAt: new Date()
      });
      
      throw error;
    }
  }

  async refundPayment(paymentId: number, refundAmount?: number): Promise<Payment> {
    const payment = await this.findOne(paymentId);
    
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException(`Cannot refund payment with status: ${payment.status}`);
    }

    const actualRefundAmount = refundAmount || payment.amount;
    
    if (actualRefundAmount > payment.amount) {
      throw new BadRequestException('Refund amount cannot be greater than payment amount');
    }

    await payment.update({
      status: PaymentStatus.REFUNDED,
      refundAmount: actualRefundAmount,
      refundedAt: new Date()
    });

    const event: PaymentRefundedEvent = {
      id: uuidv4(),
      type: EventType.PAYMENT_REFUNDED,
      timestamp: new Date(),
      source: 'payment-service',
      version: '1.0',
      data: {
        paymentId: payment.id,
        orderId: payment.orderId,
        refundAmount: actualRefundAmount,
        refundId: uuidv4(),
        reason: 'Customer refund request'
      }
    };

    await this.eventPublisher.publish(event);
    this.logger.log(`Payment refunded: ${payment.id}, amount: ${actualRefundAmount}`);

    return payment;
  }

  async getPaymentsByOrderId(orderId: number): Promise<Payment[]> {
    return this.paymentModel.findAll({
      where: { orderId },
      order: [['createdAt', 'DESC']],
    });
  }

  async getPaymentsByStatus(status: PaymentStatus): Promise<Payment[]> {
    return this.paymentModel.findAll({
      where: { status },
      order: [['createdAt', 'DESC']],
    });
  }

  private async simulatePaymentGateway(payment: Payment): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return Math.random() > 0.1;
  }
}
