import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface EmailData {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private configService: ConfigService) {}

  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      this.logger.log(`Sending email to: ${emailData.to}`, {
        subject: emailData.subject,
        to: emailData.to
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      const success = Math.random() > 0.05;
      
      if (success) {
        this.logger.log(`Email sent successfully to: ${emailData.to}`);
        return true;
      } else {
        this.logger.error(`Email sending failed to: ${emailData.to}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`Email service error for: ${emailData.to}`, error);
      return false;
    }
  }

  generateOrderConfirmationEmail(orderData: any): EmailData {
    return {
      to: orderData.userEmail,
      subject: `Order Confirmation - ${orderData.orderId}`,
      text: `Thank you for your order! Your order ${orderData.orderId} has been confirmed.`,
      html: `
        <h2>Order Confirmation</h2>
        <p>Thank you for your order!</p>
        <p><strong>Order ID:</strong> ${orderData.orderId}</p>
        <p><strong>Total Amount:</strong> $${orderData.amount}</p>
        <p>We'll notify you once your order is shipped.</p>
      `
    };
  }

  generatePaymentSuccessEmail(paymentData: any): EmailData {
    return {
      to: paymentData.userEmail,
      subject: `Payment Successful - ${paymentData.orderId}`,
      text: `Your payment for order ${paymentData.orderId} has been processed successfully.`,
      html: `
        <h2>Payment Successful</h2>
        <p>Your payment has been processed successfully!</p>
        <p><strong>Order ID:</strong> ${paymentData.orderId}</p>
        <p><strong>Amount:</strong> $${paymentData.amount}</p>
        <p><strong>Transaction ID:</strong> ${paymentData.transactionId}</p>
      `
    };
  }

  generatePaymentFailedEmail(paymentData: any): EmailData {
    return {
      to: paymentData.userEmail,
      subject: `Payment Failed - ${paymentData.orderId}`,
      text: `Your payment for order ${paymentData.orderId} could not be processed.`,
      html: `
        <h2>Payment Failed</h2>
        <p>Unfortunately, your payment could not be processed.</p>
        <p><strong>Order ID:</strong> ${paymentData.orderId}</p>
        <p><strong>Reason:</strong> ${paymentData.reason}</p>
        <p>Please try again or contact support.</p>
      `
    };
  }
}