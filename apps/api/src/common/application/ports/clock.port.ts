export interface ClockPort {
  now(): Date;
  nowTimestampMs(): number;
}
