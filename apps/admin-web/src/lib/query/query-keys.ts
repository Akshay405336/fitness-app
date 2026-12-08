export const queryKeys = {
  health: {
    all: ['health'] as const,
    liveness: () => [...queryKeys.health.all, 'liveness'] as const,
    readiness: () => [...queryKeys.health.all, 'readiness'] as const,
  },
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
    sessions: () => [...queryKeys.auth.all, 'sessions'] as const,
  },
} as const;
