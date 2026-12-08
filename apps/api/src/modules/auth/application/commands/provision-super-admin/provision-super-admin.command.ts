export class ProvisionSuperAdminCommand {
  constructor(
    public readonly input: {
      firstName?: string;
      lastName?: string;
      email?: string;
      password?: string;
    },
  ) {}
}
