export interface EncryptionPort {
  encrypt(plainText: string): string;
  decrypt(cipherPayload: string): string;
}
