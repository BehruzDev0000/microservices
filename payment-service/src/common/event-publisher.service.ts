import { Injectable, Logger } from '@nestjs/common';
import { ClientProxy, ClientProxyFactory, Transport, RmqOptions } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { DomainEvent, EventPublisher } from '../../../shared/events';

@Injectable()
export class EventPublisherService implements EventPublisher {
  private readonly logger = new Logger(EventPublisherService.name);
  private client: ClientProxy;

  constructor(private configService: ConfigService) {
    const rmqOptions: RmqOptions = {
      transport: Transport.RMQ,
      options: {
        urls: [this.configService.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672')],
        queue: 'microservice_events',
        queueOptions: {
          durable: true,
        },
      },
    };
    
    this.client = ClientProxyFactory.create(rmqOptions);
  }

  async publish(event: DomainEvent): Promise<void> {
    try {
      this.logger.log(`Publishing event: ${event.type}`, {
        eventId: event.id,
        type: event.type,
        source: event.source
      });

      await this.client.emit(event.type, event).toPromise();
      
      this.logger.log(`Event published successfully: ${event.type}`);
    } catch (error) {
      this.logger.error(`Failed to publish event: ${event.type}`, error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.client.close();
  }
}