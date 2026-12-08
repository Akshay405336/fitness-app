export interface IdGeneratorPort {
  generateUuid(): string;
  generateSecureToken(byteLength?: number): string;
}
