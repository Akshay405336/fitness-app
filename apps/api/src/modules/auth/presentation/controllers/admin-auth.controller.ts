import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Optional,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type Request } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { ApiStandardErrorResponses } from '@/common/presentation/decorators/api-standard-responses.decorator';
import { REQUEST_ID_HEADER } from '@/common/presentation/middleware/request-id.middleware';
import { LoginCommand } from '@/modules/auth/application/commands/login/login.command';
import { type LoginResult } from '@/modules/auth/application/commands/login/login.result';
import { LogoutCommand } from '@/modules/auth/application/commands/logout/logout.command';
import { type LogoutResult } from '@/modules/auth/application/commands/logout/logout.result';
import { LogoutAllCommand } from '@/modules/auth/application/commands/logout-all/logout-all.command';
import { type LogoutAllResult } from '@/modules/auth/application/commands/logout-all/logout-all.result';
import { RefreshTokenCommand } from '@/modules/auth/application/commands/refresh-token/refresh-token.command';
import { type RefreshTokenResult } from '@/modules/auth/application/commands/refresh-token/refresh-token.result';
import { RevokeSessionCommand } from '@/modules/auth/application/commands/revoke-session/revoke-session.command';
import { type RevokeSessionResult } from '@/modules/auth/application/commands/revoke-session/revoke-session.result';
import {
  AUTH_TOKEN_PORT,
  type AuthTokenPort,
} from '@/modules/auth/application/ports/auth-token.port';
import { GetCurrentAdminQuery } from '@/modules/auth/application/queries/get-current-admin/get-current-admin.query';
import { type GetCurrentAdminResult } from '@/modules/auth/application/queries/get-current-admin/get-current-admin.result';
import { ListSessionsQuery } from '@/modules/auth/application/queries/list-sessions/list-sessions.query';
import { type ListSessionsResult } from '@/modules/auth/application/queries/list-sessions/list-sessions.result';
import { AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  CurrentAdmin,
  RequireAdminRoles,
} from '@/modules/auth/presentation/decorators/current-admin.decorator';
import {
  AdminLoginRequestDto,
  AdminLogoutRequestDto,
  AdminRefreshRequestDto,
  RevokeSessionParamsDto,
} from '@/modules/auth/presentation/dto/requests/admin-auth-request.dto';
import {
  AdminProfileResponseDto,
  AdminSessionsListResponseDto,
  AdminTokenPairResponseDto,
  LogoutAllResponseDto,
  LogoutResponseDto,
  RevokeSessionResponseDto,
} from '@/modules/auth/presentation/dto/responses/admin-auth-response.dto';
import {
  AdminAuthGuard,
  extractBearerToken,
} from '@/modules/auth/presentation/guards/admin-auth.guard';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';

@ApiTags('Admin Authentication')
@ApiStandardErrorResponses()
@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Inject(AUTH_TOKEN_PORT)
    private readonly authTokens: AuthTokenPort,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Authenticate administrator with email and password' })
  @ApiResponse({ status: 200, type: AdminTokenPairResponseDto })
  async login(@Body() body: AdminLoginRequestDto, @Req() req: Request): Promise<LoginResult> {
    return this.commandBus.execute<LoginCommand, LoginResult>(
      new LoginCommand({
        email: body.email,
        password: body.password,
        ipAddress: this.resolveClientIp(req),
        userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
        requestId: this.resolveRequestId(req),
      }),
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh token pair' })
  @ApiResponse({ status: 200, type: AdminTokenPairResponseDto })
  async refresh(
    @Body() body: AdminRefreshRequestDto,
    @Req() req: Request,
  ): Promise<RefreshTokenResult> {
    const refreshToken = body.refreshToken ?? extractBearerToken(req.headers.authorization) ?? '';
    return this.commandBus.execute<RefreshTokenCommand, RefreshTokenResult>(
      new RefreshTokenCommand({
        refreshToken,
        ipAddress: this.resolveClientIp(req),
        requestId: this.resolveRequestId(req),
      }),
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the current administrator session' })
  @ApiResponse({ status: 200, type: LogoutResponseDto })
  async logout(@Body() body: AdminLogoutRequestDto, @Req() req: Request): Promise<LogoutResult> {
    let adminUserId: string | undefined;
    let sessionId: string | undefined;

    const bearerToken = extractBearerToken(req.headers.authorization);
    if (bearerToken) {
      try {
        const claims = await this.authTokens.verifyAccessToken(bearerToken);
        adminUserId = claims.sub;
        sessionId = claims.sid;
      } catch {
        // Fall back to refresh token if access token is already expired.
      }
    }

    return this.commandBus.execute<LogoutCommand, LogoutResult>(
      new LogoutCommand({
        adminUserId,
        sessionId,
        refreshToken: body?.refreshToken,
        ipAddress: this.resolveClientIp(req),
        requestId: this.resolveRequestId(req),
      }),
    );
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminAuthGuard)
  @RequireAdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Revoke all active sessions for the current administrator' })
  @ApiResponse({ status: 200, type: LogoutAllResponseDto })
  async logoutAll(
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<LogoutAllResult> {
    return this.commandBus.execute<LogoutAllCommand, LogoutAllResult>(
      new LogoutAllCommand({
        adminUserId: admin.id,
        sessionId: admin.sessionId,
        ipAddress: this.resolveClientIp(req),
        requestId: this.resolveRequestId(req),
      }),
    );
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  @RequireAdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get the currently authenticated administrator profile' })
  @ApiResponse({ status: 200, type: AdminProfileResponseDto })
  async getCurrentAdmin(@CurrentAdmin() admin: AuthenticatedAdmin): Promise<GetCurrentAdminResult> {
    return this.queryBus.execute<GetCurrentAdminQuery, GetCurrentAdminResult>(
      new GetCurrentAdminQuery(admin.id),
    );
  }

  @Get('sessions')
  @UseGuards(AdminAuthGuard)
  @RequireAdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'List active authentication sessions for the current administrator' })
  @ApiResponse({ status: 200, type: AdminSessionsListResponseDto })
  async listSessions(@CurrentAdmin() admin: AuthenticatedAdmin): Promise<ListSessionsResult> {
    return this.queryBus.execute<ListSessionsQuery, ListSessionsResult>(
      new ListSessionsQuery(admin.id, admin.sessionId),
    );
  }

  @Delete('sessions/:id')
  @UseGuards(AdminAuthGuard)
  @RequireAdminRoles(AdminRole.SUPER_ADMIN)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Revoke a specific active session belonging to the current administrator',
  })
  @ApiResponse({ status: 200, type: RevokeSessionResponseDto })
  async revokeSession(
    @Param() params: RevokeSessionParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<RevokeSessionResult> {
    return this.commandBus.execute<RevokeSessionCommand, RevokeSessionResult>(
      new RevokeSessionCommand({
        adminUserId: admin.id,
        currentSessionId: admin.sessionId,
        targetSessionId: params.id,
        ipAddress: this.resolveClientIp(req),
        requestId: this.resolveRequestId(req),
      }),
    );
  }

  private resolveClientIp(req: Request): string | null {
    // Express `req.ip` only honors X-Forwarded-For when `TRUST_PROXY=true`.
    const rawIp = req.ip ?? req.socket?.remoteAddress;
    return rawIp ? rawIp.slice(0, 64) : null;
  }

  private resolveRequestId(req: Request): string | null {
    const fromCtx = this.requestContext?.getRequestId();
    if (fromCtx) {
      return fromCtx;
    }
    const headerVal = req.headers[REQUEST_ID_HEADER];
    return typeof headerVal === 'string' ? headerVal : null;
  }
}
