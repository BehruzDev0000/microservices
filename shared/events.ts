export enum EventType {
  ORDER_CREATED = 'order.created',
  ORDER_UPDATED = 'order.updated', 
  ORDER_CANCELLED = 'order.cancelled',
  ORDER_COMPLETED = 'order.completed',
  
  PAYMENT_INITIATED = 'payment.initiated',
  PAYMENT_PROCESSED = 'payment.processed',
  PAYMENT_FAILED = 'payment.failed',
  PAYMENT_REFUNDED = 'payment.refunded',
  
  NOTIFICATION_SENT = 'notification.sent',
  NOTIFICATION_FAILED = 'notification.failed',
  
  USER_REGISTERED = 'user.registered',
  USER_UPDATED = 'user.updated'
}

export interface BaseEvent {
  id: string;
  type: EventType;
  timestamp: Date;
  source: string;
  version: string;
}

export interface OrderCreatedEvent extends BaseEvent {
  type: EventType.ORDER_CREATED;
  data: {
    orderId: number;
    userId: number;
    items: Array<{
      productId: number;
      quantity: number;
      price: number;
    }>;
    totalAmount: number;
    status: string;
  };
}

export interface OrderUpdatedEvent extends BaseEvent {
  type: EventType.ORDER_UPDATED;
  data: {
    orderId: number;
    status: string;
    updatedFields: any;
  };
}

export interface OrderCancelledEvent extends BaseEvent {
  type: EventType.ORDER_CANCELLED;
  data: {
    orderId: number;
    reason: string;
    refundAmount?: number;
  };
}

export interface OrderCompletedEvent extends BaseEvent {
  type: EventType.ORDER_COMPLETED;
  data: {
    orderId: number;
    completedAt: Date;
    deliveryInfo?: any;
  };
}

export interface PaymentInitiatedEvent extends BaseEvent {
  type: EventType.PAYMENT_INITIATED;
  data: {
    paymentId: number;
    orderId: number;
    amount: number;
    currency: string;
    paymentMethod: string;
  };
}

export interface PaymentProcessedEvent extends BaseEvent {
  type: EventType.PAYMENT_PROCESSED;
  data: {
    paymentId: number;
    orderId: number;
    amount: number;
    transactionId: string;
    processedAt: Date;
  };
}

export interface PaymentFailedEvent extends BaseEvent {
  type: EventType.PAYMENT_FAILED;
  data: {
    paymentId: number;
    orderId: number;
    amount: number;
    reason: string;
    errorCode: string;
  };
}

export interface PaymentRefundedEvent extends BaseEvent {
  type: EventType.PAYMENT_REFUNDED;
  data: {
    paymentId: number;
    orderId: number;
    refundAmount: number;
    refundId: string;
    reason: string;
  };
}

export interface NotificationSentEvent extends BaseEvent {
  type: EventType.NOTIFICATION_SENT;
  data: {
    notificationId: number;
    userId: number;
    type: string;
    channel: string;
    sentAt: Date;
  };
}

export interface NotificationFailedEvent extends BaseEvent {
  type: EventType.NOTIFICATION_FAILED;
  data: {
    notificationId: number;
    userId: number;
    type: string;
    channel: string;
    reason: string;
    retryCount: number;
  };
}

export interface UserRegisteredEvent extends BaseEvent {
  type: EventType.USER_REGISTERED;
  data: {
    userId: number;
    email: string;
    name: string;
    registeredAt: Date;
  };
}

export interface UserUpdatedEvent extends BaseEvent {
  type: EventType.USER_UPDATED;
  data: {
    userId: number;
    updatedFields: any;
    updatedAt: Date;
  };
}

export type DomainEvent = 
  | OrderCreatedEvent
  | OrderUpdatedEvent
  | OrderCancelledEvent
  | OrderCompletedEvent
  | PaymentInitiatedEvent
  | PaymentProcessedEvent
  | PaymentFailedEvent
  | PaymentRefundedEvent
  | NotificationSentEvent
  | NotificationFailedEvent
  | UserRegisteredEvent
  | UserUpdatedEvent;

export interface EventPublisher {
  publish(event: DomainEvent): Promise<void>;
}

export interface EventHandler<T extends DomainEvent = DomainEvent> {
  handle(event: T): Promise<void>;
}

export const QUEUE_NAMES = {
  ORDER_QUEUE: 'order_queue',
  PAYMENT_QUEUE: 'payment_queue',
  NOTIFICATION_QUEUE: 'notification_queue',
  DEAD_LETTER_QUEUE: 'dead_letter_queue'
} as const;

export const EXCHANGE_NAMES = {
  ORDER_EXCHANGE: 'order_exchange',
  PAYMENT_EXCHANGE: 'payment_exchange',
  NOTIFICATION_EXCHANGE: 'notification_exchange',
  MAIN_EXCHANGE: 'microservice_exchange'
} as const;