import { Table, Column, Model, DataType, PrimaryKey, Default, CreatedAt, UpdatedAt } from 'sequelize-typescript';

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

export enum PaymentMethod {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  PAYPAL = 'paypal',
  BANK_TRANSFER = 'bank_transfer',
  CRYPTO = 'crypto'
}

@Table({
  tableName: 'payments',
  timestamps: true
})
export class Payment extends Model<Payment> {
  @PrimaryKey
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true
  })
  declare id: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'order_id'
  })
  orderId: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'user_id'
  })
  userId: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false
  })
  amount: number;

  @Column({
    type: DataType.STRING(3),
    allowNull: false,
    defaultValue: 'USD'
  })
  currency: string;

  @Column({
    type: DataType.ENUM(...Object.values(PaymentMethod)),
    allowNull: false,
    field: 'payment_method'
  })
  paymentMethod: PaymentMethod;

  @Column({
    type: DataType.ENUM(...Object.values(PaymentStatus)),
    allowNull: false,
    defaultValue: PaymentStatus.PENDING
  })
  status: PaymentStatus;

  @Column({
    type: DataType.STRING,
    allowNull: true,
    field: 'transaction_id'
  })
  transactionId?: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
    field: 'gateway_reference'
  })
  gatewayReference?: string;

  @Column({
    type: DataType.JSONB,
    allowNull: true,
    field: 'payment_details'
  })
  paymentDetails?: any;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'failure_reason'
  })
  failureReason?: string;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'processed_at'
  })
  processedAt?: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'failed_at'
  })
  failedAt?: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'refunded_at'
  })
  refundedAt?: Date;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: true,
    field: 'refund_amount'
  })
  refundAmount?: number;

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
