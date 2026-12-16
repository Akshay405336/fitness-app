export class ListWorkoutDaysQuery {
  constructor(
    public readonly input: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: string;
      sortOrder?: string;
    },
  ) {}
}
