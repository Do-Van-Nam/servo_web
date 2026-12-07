import { Injectable, Logger } from '@nestjs/common';
import { type SmsSender } from '../application/reservations.port';

/** Development SMS adapter: logs instead of sending. Replace with a real provider in production. */
@Injectable()
export class LogSmsSender implements SmsSender {
  private readonly logger = new Logger('Sms');

  send(phone: string, message: string): Promise<void> {
    const masked = phone.replace(/\d(?=\d{3})/g, '•');
    this.logger.log(`to ${masked}: ${message}`);
    return Promise.resolve();
  }
}
