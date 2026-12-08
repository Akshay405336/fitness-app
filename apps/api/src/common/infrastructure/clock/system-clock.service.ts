import { Injectable } from '@nestjs/common';

import { type ClockPort } from '@/common/application/ports/clock.port';

@Injectable()
export class SystemClockService implements ClockPort {
  now(): Date {
    return new Date();
  }

  nowTimestampMs(): number {
    return Date.now();
  }
}
