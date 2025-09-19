import { Controller, Get, Post, Body, Patch, Param, Delete, Query, BadRequestException } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentStatus } from './entities/payment.entity';
import type { OrderCreatedEvent, OrderCancelledEvent } from '../../../shared/events';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentsService.create(createPaymentDto);
  }

  @Get()
  findAll(@Query('userId') userId?: string) {
    return this.paymentsService.findAll(userId);
  }

  @Get('status/:status')
  findByStatus(@Param('status') status: PaymentStatus) {
    return this.paymentsService.getPaymentsByStatus(status);
  }

  @Get('order/:orderId')
  findByOrderId(@Param('orderId') orderId: string) {
    return this.paymentsService.getPaymentsByOrderId(+orderId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    return this.paymentsService.update(+id, updatePaymentDto);
  }

  @Patch(':id/process')
  processPayment(@Param('id') id: string) {
    return this.paymentsService.processPayment(+id);
  }

  @Patch(':id/refund')
  refundPayment(
    @Param('id') id: string, 
    @Body('refundAmount') refundAmount?: number
  ) {
    return this.paymentsService.refundPayment(+id, refundAmount);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.paymentsService.remove(+id);
  }

  @MessagePattern('order.created')
  async handleOrderCreated(@Payload() event: OrderCreatedEvent) {
    const createPaymentDto: CreatePaymentDto = {
      orderId: event.data.orderId,
      userId: event.data.userId,
      amount: event.data.totalAmount,
      currency: 'USD',
      paymentMethod: 'credit_card' as any,
    };
    
    return this.paymentsService.create(createPaymentDto);
  }

  @MessagePattern('order.cancelled')
  async handleOrderCancelled(@Payload() event: OrderCancelledEvent) {
    const payments = await this.paymentsService.getPaymentsByOrderId(event.data.orderId);
    
    for (const payment of payments) {
      if (payment.status === PaymentStatus.COMPLETED) {
        await this.paymentsService.refundPayment(payment.id, event.data.refundAmount);
      }
    }
    
    return { message: 'Order cancellation processed' };
  }
}
