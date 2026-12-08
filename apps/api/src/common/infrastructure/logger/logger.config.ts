import { type IncomingMessage, type ServerResponse } from 'node:http';

import { RequestMethod } from '@nestjs/common';
import { type Params } from 'nestjs-pino';

import { type LoggerConfig } from '@/config/logger.config';

export const REDACTED_LOG_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.accessToken',
  '*.refreshToken',
  '*.token',
  '*.totpSecret',
  '*.otpAuthUri',
  '*.secret',
  '*.apiKey',
  '*.encryptionKey',
  '*.healthNotes',
  '*.medicalHistory',
  '*.privateNotes',
];

export function buildPinoParams(config: LoggerConfig): Params {
  return {
    forRoutes: [{ path: '{*path}', method: RequestMethod.ALL }],
    pinoHttp: {
      level: config.level,
      redact: {
        paths: REDACTED_LOG_PATHS,
        censor: '[REDACTED]',
      },
      genReqId: (req: IncomingMessage) => {
        const existingId = req.headers['x-request-id'];
        if (typeof existingId === 'string' && existingId.trim().length > 0) {
          return existingId;
        }
        return 'unknown';
      },
      customProps: (req: IncomingMessage) => ({
        correlationId: req.headers['x-correlation-id'] ?? req.headers['x-request-id'],
      }),
      serializers: {
        req: (req: IncomingMessage & { id?: string; method?: string; url?: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res: ServerResponse) => ({
          statusCode: res.statusCode,
        }),
      },
      autoLogging: {
        ignore: (req: IncomingMessage) => {
          const url = req.url ?? '';
          return url.endsWith('/health/live');
        },
      },
      transport: config.pretty
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              singleLine: true,
              translateTime: 'SYS:standard',
            },
          }
        : undefined,
    },
  };
}
