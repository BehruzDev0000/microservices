import { Table, Column, Model, DataType, PrimaryKey, Default, CreatedAt, UpdatedAt } from 'sequelize-typescript';

export enum NotificationStatus {
  PENDING = 'pending',
  SENT = 'sent',
  FAILED = 'failed',
  RETRY = 'retry'
}

export enum NotificationType {
  ORDER_CONFIRMATION = 'order_confirmation',
  PAYMENT_SUCCESS = 'payment_success',
  PAYMENT_FAILED = 'payment_failed',
  ORDER_SHIPPED = 'order_shipped',
  ORDER_DELIVERED = 'order_delivered',
  ORDER_CANCELLED = 'order_cancelled',
  REFUND_PROCESSED = 'refund_processed',
  WELCOME = 'welcome',
  PROMOTIONAL = 'promotional'
}

export enum NotificationChannel {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  IN_APP = 'in_app'
}

@Table({
  tableName: 'notifications',
  timestamps: true
})
export class Notification extends Model<Notification> {
  @PrimaryKey
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true
  })
  declare id: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'user_id'
  })
  userId: number;

  @Column({
    type: DataType.ENUM(...Object.values(NotificationType)),
    allowNull: false
  })
  type: NotificationType;

  @Column({
    type: DataType.ENUM(...Object.values(NotificationChannel)),
    allowNull: false
  })
  channel: NotificationChannel;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  title: string;

  @Column({
    type: DataType.TEXT,
    allowNull: false
  })
  message: string;

  @Column({
    type: DataType.JSONB,
    allowNull: true
  })
  data?: any;

  @Column({
    type: DataType.ENUM(...Object.values(NotificationStatus)),
    allowNull: false,
    defaultValue: NotificationStatus.PENDING
  })
  status: NotificationStatus;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  recipient: string;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'sent_at'
  })
  sentAt?: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'failed_at'
  })
  failedAt?: Date;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'failure_reason'
  })
  failureReason?: string;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'retry_count'
  })
  retryCount: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 3,
    field: 'max_retries'
  })
  maxRetries: number;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'scheduled_for'
  })
  scheduledFor?: Date;

  @CreatedAt
  @Column({
    field: 'created_at'
  })
  declare createdAt: Date;

  @UpdatedAt
  @Column({
    field: 'updated_at'
  })
  declare updatedAt: Date;
}
