import { Table, Column, Model, DataType, PrimaryKey, Default, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Order } from './order.entity';

@Table({
  tableName: 'order_items',
  timestamps: true
})
export class OrderItem extends Model<OrderItem> {
  @PrimaryKey
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true
  })
  declare id: number;

  @ForeignKey(() => Order)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'order_id'
  })
  orderId: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    field: 'product_id'
  })
  productId: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    field: 'product_name'
  })
  productName: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    field: 'product_description'
  })
  productDescription: string;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 1
  })
  quantity: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
    field: 'unit_price'
  })
  unitPrice: number;

  @Column({
    type: DataType.DECIMAL(10, 2),
    allowNull: false,
    field: 'total_price'
  })
  totalPrice: number;

  @Column({
    type: DataType.JSONB,
    allowNull: true,
    field: 'product_metadata'
  })
  productMetadata: any;

  @BelongsTo(() => Order)
  order: Order;
}