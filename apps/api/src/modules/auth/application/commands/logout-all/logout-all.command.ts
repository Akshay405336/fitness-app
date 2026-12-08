export class LogoutAllCommand {
  constructor(
    public readonly input: {
      adminUserId: string;
      sessionId: string;
      ipAddress: string | null;
      requestId: string | null;
    },
  ) {}
}
