import { registerAs } from '@nestjs/config';

export interface MailConfig {
  enabled: boolean;
  host: string | undefined;
  port: number;
  secure: boolean;
  user: string | undefined;
  password: string | undefined;
  from: string | undefined;
}

export const mailConfig = registerAs('mail', (): MailConfig => ({
  enabled: process.env['MAIL_ENABLED'] === 'true' || process.env['MAIL_ENABLED'] === '1',
  host: process.env['SMTP_HOST'] || undefined,
  port: Number(process.env['SMTP_PORT'] ?? 587),
  secure: process.env['SMTP_SECURE'] === 'true' || process.env['SMTP_SECURE'] === '1',
  user: process.env['SMTP_USER'] || undefined,
  password: process.env['SMTP_PASSWORD'] || undefined,
  from: process.env['MAIL_FROM'] || undefined,
}));
