import { Module } from '@nestjs/common';
import { StaffEventsQuery } from './application/staff-events.query';
import { EventsController } from './presentation/events.controller';

@Module({ controllers: [EventsController], providers: [StaffEventsQuery] })
export class EventsModule {}
