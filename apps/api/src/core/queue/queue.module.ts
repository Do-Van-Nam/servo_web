import { Global, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { QueueService } from './queue.service';
import { WorkerHost } from './worker-host.service';

@Global()
@Module({
  imports: [DiscoveryModule],
  providers: [QueueService, WorkerHost],
  exports: [QueueService],
})
export class QueueModule {}
