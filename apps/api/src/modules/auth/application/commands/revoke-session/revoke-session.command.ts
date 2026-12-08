export class RevokeSessionCommand {
  constructor(
    public readonly input: {
      adminUserId: string;
      currentSessionId: string;
      targetSessionId: string;
      ipAddress: string | null;
      requestId: string | null;
    },
  ) {}
}
