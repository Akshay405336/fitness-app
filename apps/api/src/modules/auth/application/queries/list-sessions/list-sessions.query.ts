export class ListSessionsQuery {
  constructor(
    public readonly adminUserId: string,
    public readonly currentSessionId: string,
  ) {}
}
