export class LogoutCommand {
  constructor(
    public readonly input: {
      adminUserId?: string;
      sessionId?: string;
      refreshToken?: string;
      ipAddress: string | null;
      requestId: string | null;
    },
  ) {}
}
