export interface RequestContextData {
  requestId: string;
  correlationId: string;
}

export interface RequestContextPort {
  run<T>(context: RequestContextData, callback: () => T): T;
  getStore(): RequestContextData | undefined;
  getRequestId(): string | undefined;
  getCorrelationId(): string | undefined;
}
