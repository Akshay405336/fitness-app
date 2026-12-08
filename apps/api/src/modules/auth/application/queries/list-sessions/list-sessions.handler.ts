import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { type ClockPort } from '@/common/application/ports/clock.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { parseUserAgentInfo } from '@/modules/auth/application/services/user-agent-parser';
import {
  AUTH_SESSION_REPOSITORY,
  type AuthSessionRepository,
} from '@/modules/auth/domain/repositories/auth-session.repository';

import { ListSessionsQuery } from './list-sessions.query';
import { type ListSessionsResult } from './list-sessions.result';

@QueryHandler(ListSessionsQuery)
export class ListSessionsHandler implements IQueryHandler<ListSessionsQuery, ListSessionsResult> {
  constructor(
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(query: ListSessionsQuery): Promise<ListSessionsResult> {
    const now = this.clock.now();
    const activeSessions = await this.sessions.findActiveByAdminId(query.adminUserId, now);

    return {
      sessions: activeSessions.map((session) => {
        const uaInfo = parseUserAgentInfo(session.userAgent);
        return {
          id: session.id,
          deviceName: session.deviceName ?? uaInfo.deviceName,
          browser: uaInfo.browser,
          os: uaInfo.os,
          createdAt: session.createdAt.toISOString(),
          lastUsedAt: session.lastUsedAt.toISOString(),
          expiresAt: session.expiresAt.toISOString(),
          isCurrent: session.id === query.currentSessionId,
        };
      }),
    };
  }
}
