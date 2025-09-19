import { Table, Column, Model, DataType, PrimaryKey, Default, CreatedAt, UpdatedAt, HasMany } from 'sequelize-typescript';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

@Table({
  tableName: 'orders',
  timestamps: true
})
export class Order extends Model<Order> {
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
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
    field: 'total_amount'
  })
  totalAmount: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: true,
    field: 'discount_amount'
  })
  discountAmount: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: true,
    field: 'tax_amount'
  })
  taxAmount: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
    field: 'final_amount'
  })
  finalAmount: number;

  @Column({
    type: DataType.ENUM(...Object.values(OrderStatus)),
    allowNull: false,
    defaultValue: OrderStatus.PENDING
  })
  status: OrderStatus;

  @Column({
    type: DataType.JSONB,
    allowNull: true,
    field: 'shipping_address'
  })
  shippingAddress: any;

  @Column({
    type: DataType.JSONB,
    allowNull: true,
    field: 'billing_address'
  })
  billingAddress: any;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  notes?: string;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'shipped_at'
  })
  shippedAt: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'delivered_at'
  })
  deliveredAt: Date;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    field: 'cancelled_at'
  })
  cancelledAt: Date;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'cancellation_reason'
  })
  cancellationReason: string;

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

  declare items: any[];
}
