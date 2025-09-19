import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order, OrderStatus } from './entities/order.entity';
import { EventPublisherService } from '../common/event-publisher.service';
import { OrderCreatedEvent, OrderUpdatedEvent, OrderCancelledEvent, EventType } from '../../../shared/events';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectModel(Order)
    private orderModel: typeof Order,
    private eventPublisher: EventPublisherService,
  ) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    try {
      const totalAmount = createOrderDto.items.reduce(
        (sum, item) => sum + (item.unitPrice * item.quantity),
        0
      );
      
      const discountAmount = createOrderDto.discountAmount || 0;
      const taxAmount = createOrderDto.taxAmount || 0;
      const finalAmount = totalAmount - discountAmount + taxAmount;

      const order = await this.orderModel.create({
        userId: createOrderDto.userId,
        totalAmount,
        discountAmount,
        taxAmount,
        finalAmount,
        status: OrderStatus.PENDING,
        shippingAddress: createOrderDto.shippingAddress,
        billingAddress: createOrderDto.billingAddress,
        notes: createOrderDto.notes,
      } as any);

      const event: OrderCreatedEvent = {
        id: uuidv4(),
        type: EventType.ORDER_CREATED,
        timestamp: new Date(),
        source: 'order-service',
        version: '1.0',
        data: {
          orderId: order.id,
          userId: order.userId,
          items: createOrderDto.items.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.unitPrice
          })),
          totalAmount: finalAmount,
          status: order.status
        }
      };

      await this.eventPublisher.publish(event);
      this.logger.log(`Order created: ${order.id}`);

      return order;
    } catch (error) {
      this.logger.error('Failed to create order', error);
      throw new BadRequestException('Failed to create order');
    }
  }

  async findAll(userId?: string): Promise<Order[]> {
    const whereClause = userId ? { userId } : {};
    return this.orderModel.findAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
    });
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderModel.findByPk(id);
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async update(id: number, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOne(id);
    
    const updateData: any = { ...updateOrderDto };
    
    if (updateData.shippedAt) {
      updateData.shippedAt = new Date(updateData.shippedAt);
    }
    if (updateData.deliveredAt) {
      updateData.deliveredAt = new Date(updateData.deliveredAt);
    }
    if (updateData.cancelledAt) {
      updateData.cancelledAt = new Date(updateData.cancelledAt);
    }
    
    const oldStatus = order.status;
    await order.update(updateData);
    
    if (updateOrderDto.status && updateOrderDto.status !== oldStatus) {
      const event: OrderUpdatedEvent = {
        id: uuidv4(),
        type: EventType.ORDER_UPDATED,
        timestamp: new Date(),
        source: 'order-service',
        version: '1.0',
        data: {
          orderId: order.id,
          status: order.status,
          updatedFields: updateOrderDto
        }
      };

      await this.eventPublisher.publish(event);
      this.logger.log(`Order updated: ${order.id}, status changed from ${oldStatus} to ${order.status}`);
    }

    return order;
  }

  async cancel(id: number, reason: string): Promise<Order> {
    const order = await this.findOne(id);
    
    if ([OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(order.status)) {
      throw new BadRequestException(`Cannot cancel order with status: ${order.status}`);
    }

    await order.update({
      status: OrderStatus.CANCELLED,
      cancelledAt: new Date(),
      cancellationReason: reason
    });

    const event: OrderCancelledEvent = {
      id: uuidv4(),
      type: EventType.ORDER_CANCELLED,
      timestamp: new Date(),
      source: 'order-service',
      version: '1.0',
      data: {
        orderId: order.id,
        reason,
        refundAmount: order.finalAmount
      }
    };

    await this.eventPublisher.publish(event);
    this.logger.log(`Order cancelled: ${order.id}, reason: ${reason}`);

    return order;
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOne(id);
    await order.destroy();
    this.logger.log(`Order deleted: ${id}`);
  }

  async updateStatus(orderId: number, status: OrderStatus): Promise<Order> {
    return this.update(orderId, { status });
  }

  async getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
    return this.orderModel.findAll({
      where: { status },
      order: [['createdAt', 'DESC']],
    });
  }

  async getOrdersByUserId(userId: string): Promise<Order[]> {
    return this.orderModel.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });
  }
}
