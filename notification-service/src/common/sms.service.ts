import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SmsData {
  to: string;
  message: string;
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private configService: ConfigService) {}

  async sendSms(smsData: SmsData): Promise<boolean> {
    try {
      this.logger.log(`Sending SMS to: ${smsData.to}`, {
        message: smsData.message.substring(0, 50) + '...',
        to: smsData.to
      });

      await new Promise(resolve => setTimeout(resolve, 500));

      const success = Math.random() > 0.1;
      
      if (success) {
        this.logger.log(`SMS sent successfully to: ${smsData.to}`);
        return true;
      } else {
        this.logger.error(`SMS sending failed to: ${smsData.to}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`SMS service error for: ${smsData.to}`, error);
      return false;
    }
  }

  generateOrderConfirmationSms(orderData: any): SmsData {
    return {
      to: orderData.userPhone,
      message: `Order confirmed! Your order ${orderData.orderId} for $${orderData.amount} has been received. Thank you for shopping with us!`
    };
  }

  generatePaymentSuccessSms(paymentData: any): SmsData {
    return {
      to: paymentData.userPhone,
      message: `Payment successful! Your payment of $${paymentData.amount} for order ${paymentData.orderId} has been processed.`
    };
  }

  generatePaymentFailedSms(paymentData: any): SmsData {
    return {
      to: paymentData.userPhone,
      message: `Payment failed for order ${paymentData.orderId}. Reason: ${paymentData.reason}. Please try again or contact support.`
    };
  }

  generateOrderShippedSms(orderData: any): SmsData {
    return {
      to: orderData.userPhone,
      message: `Your order ${orderData.orderId} has been shipped! Track your package with the tracking number provided in your email.`
    };
  }
}