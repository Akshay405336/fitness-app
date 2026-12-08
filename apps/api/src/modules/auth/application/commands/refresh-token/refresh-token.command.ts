export class RefreshTokenCommand {
  constructor(
    public readonly input: {
      refreshToken: string;
      ipAddress: string | null;
      requestId: string | null;
    },
  ) {}
}
