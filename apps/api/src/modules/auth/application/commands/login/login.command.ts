export class LoginCommand {
  constructor(
    public readonly input: {
      email: string;
      password: string;
      ipAddress: string | null;
      userAgent: string | null;
      requestId: string | null;
    },
  ) {}
}
