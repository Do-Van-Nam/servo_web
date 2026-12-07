import { Global, Module } from '@nestjs/common';
import { MailTransport } from './mail-transport';
import { MailProcessor } from './mail.processor';
import { MailService } from './mail.service';

@Global()
@Module({
  providers: [MailTransport, MailService, MailProcessor],
  exports: [MailService],
})
export class MailModule {}
