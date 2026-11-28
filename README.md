# Order, Payment and Notification Services

Start with the [local setup](#quick-start-with-docker), then follow the [order-flow walkthrough](#test-complete-order-flow) to make an order, submit a payment and check notifications.

## Project Overview

This is a complete microservice system with 3 services:
- **Order Service** (Port: 3001) - Manages orders
- **Payment Service** (Port: 3002) - Handles payments  
- **Notification Service** (Port: 3003) - Sends notifications

Each service has its own PostgreSQL database and communicates via RabbitMQ events.

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Order Service │    │ Payment Service │    │Notification Svc │
│     :3001       │    │     :3002       │    │     :3003       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │    RabbitMQ     │
                    │     :5672       │
                    └─────────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ PostgreSQL      │    │ PostgreSQL      │    │ PostgreSQL      │
│ Order DB :5435  │    │ Payment DB :5433│    │ Notification DB │
│                 │    │                 │    │     :5434       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Features

### Events System (12+ Events)
- ORDER_CREATED, ORDER_UPDATED, ORDER_CANCELLED
- PAYMENT_INITIATED, PAYMENT_PROCESSED, PAYMENT_FAILED
- NOTIFICATION_SENT, NOTIFICATION_FAILED
- USER_REGISTERED, USER_UPDATED
- INVENTORY_UPDATED, REFUND_PROCESSED

### Database Features
- Auto-increment integer primary keys
- Comprehensive order management
- Payment processing with multiple methods
- Multi-channel notifications (Email, SMS, Push)

## Prerequisites

1. **Docker Desktop** - Must be installed and running
2. **Node.js** - Version 18+ 
3. **Git** - For version control

## Quick Start with Docker

### Step 1: Start Docker Infrastructure

```bash
git clone https://github.com/BehruzDev0000/microservices.git
cd microservices
docker compose up -d
```

This will start:
- PostgreSQL databases (3 instances)
- RabbitMQ message broker
- Redis cache

### Step 2: Verify Infrastructure

```bash
# Check all containers are running
docker compose ps

# You should see 5 services running:
# - microservice-order-db-1 (PostgreSQL on port 5435)
# - microservice-payment-db-1 (PostgreSQL on port 5433) 
# - microservice-notification-db-1 (PostgreSQL on port 5434)
# - microservice-rabbitmq-1 (RabbitMQ on ports 5672, 15672)
# - microservice-redis-1 (Redis on port 6380)
```

### Step 3: Install Dependencies

```bash
# Install dependencies for all services
cd order-service && npm install && cd ..
cd payment-service && npm install && cd ..
cd notification-service && npm install && cd ..
```

### Step 4: Build All Services

```bash
# Build each service
cd order-service && npm run build && cd ..
cd payment-service && npm run build && cd ..
cd notification-service && npm run build && cd ..
```

### Step 5: Start Microservices

Open 3 separate terminal windows and run:

**Terminal 1 - Order Service:**
```bash
cd order-service
npm run start:dev
```

**Terminal 2 - Payment Service:**
```bash
cd payment-service  
npm run start:dev
```

**Terminal 3 - Notification Service:**
```bash
cd notification-service
npm run start:dev
```

## Service URLs

- **Order Service API**: http://localhost:3001
- **Payment Service API**: http://localhost:3002
- **Notification Service API**: http://localhost:3003
- **RabbitMQ Management**: http://localhost:15672 (guest/guest)

## API Endpoints

### Order Service (Port 3001)

```bash
# Create Order
POST http://localhost:3001/orders
Content-Type: application/json

{
  "userId": 1,
  "totalAmount": 100.00,
  "shippingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "country": "USA"
  }
}

# Get All Orders
GET http://localhost:3001/orders

# Get Order by ID
GET http://localhost:3001/orders/1

# Update Order
PUT http://localhost:3001/orders/1
Content-Type: application/json

{
  "status": "confirmed"
}
```

### Payment Service (Port 3002)

```bash
# Process Payment
POST http://localhost:3002/payments
Content-Type: application/json

{
  "orderId": 1,
  "userId": 1,
  "amount": 100.00,
  "paymentMethod": "credit_card"
}

# Get Payment by ID
GET http://localhost:3002/payments/1

# Get Payments by Order
GET http://localhost:3002/payments/order/1
```

### Notification Service (Port 3003)

```bash
# Send Notification
POST http://localhost:3003/notifications
Content-Type: application/json

{
  "userId": 1,
  "type": "order_confirmation",
  "channel": "email",
  "title": "Order Confirmed",
  "message": "Your order has been confirmed",
  "recipient": "user@example.com"
}

# Get Notifications
GET http://localhost:3003/notifications

# Get User Notifications
GET http://localhost:3003/notifications/user/1
```

## Testing the System

### Test Complete Order Flow

Run these requests after starting all three services. In the payment request, replace the example `orderId` with the ID returned by the order service. Check the payment response and query notifications for the same user.

```bash
# 1. Create an order
curl -X POST http://localhost:3001/orders \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "totalAmount": 150.00,
    "shippingAddress": {
      "street": "123 Test St",
      "city": "Test City",
      "country": "USA"
    }
  }'

# 2. Process payment for the order
curl -X POST http://localhost:3002/payments \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": 1,
    "userId": 1, 
    "amount": 150.00,
    "paymentMethod": "credit_card"
  }'

# 3. Check if notification was sent
curl http://localhost:3003/notifications/user/1
```

## Environment Configuration

Each service has its own `.env` file with these configurations:

### Database Ports
- Order Service: PostgreSQL on port 5435
- Payment Service: PostgreSQL on port 5433  
- Notification Service: PostgreSQL on port 5434

### Message Queue
- RabbitMQ: localhost:5672 (guest/guest)
- Management UI: localhost:15672

### Cache
- Redis: localhost:6380

## Development Commands

```bash
# Start in development mode (with hot reload)
npm run start:dev

# Build for production
npm run build

# Start production build
npm run start:prod

# Lint code
npm run lint

# Format code
npm run format
```

## Troubleshooting

### Docker Issues

```bash
# If containers fail to start, check logs
docker-compose logs

# Restart all services
docker-compose down
docker-compose up -d

# Remove all containers and volumes
docker-compose down -v
docker-compose up -d
```

### Port Conflicts

If you get port conflicts, modify `docker-compose.yml`:
- Change the left side of port mapping (e.g., `5435:5432` → `5436:5432`)
- Update corresponding `.env` files

### Service Issues

```bash
# Check service logs
npm run start:dev

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Rebuild TypeScript
npm run build
```

### Database Connection Issues

1. Ensure Docker containers are running: `docker-compose ps`
2. Check database credentials in `.env` files
3. Verify port configurations match between docker-compose.yml and .env files

### RabbitMQ Connection Issues

1. Access RabbitMQ Management UI: http://localhost:15672
2. Login with guest/guest
3. Check if queues are created: order_queue, payment_queue, notification_queue

## Production Deployment

For production deployment:

1. Update environment variables for production databases
2. Use proper secrets management
3. Configure load balancers
4. Set up monitoring and logging
5. Use production-ready message queue setup

## Architecture Benefits

- **Scalability**: Each service can be scaled independently
- **Fault Tolerance**: Service failures don't affect other services  
- **Technology Diversity**: Each service can use different technologies
- **Event-Driven**: Loose coupling through message queues
- **Database Isolation**: Each service owns its data

## Event Flow Example

1. User creates order → ORDER_CREATED event
2. Payment service processes payment → PAYMENT_PROCESSED event  
3. Notification service sends confirmation → NOTIFICATION_SENT event
4. Order service updates status → ORDER_UPDATED event

This creates a complete, event-driven microservice architecture with proper separation of concerns.