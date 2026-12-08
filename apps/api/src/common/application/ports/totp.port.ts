export interface TotpGenerationResult {
  secret: string;
  otpAuthUri: string;
}

export interface TotpPort {
  generateSecret(accountName: string, issuer?: string): TotpGenerationResult;
  verifyToken(secret: string, token: string, window?: number): boolean;
}
