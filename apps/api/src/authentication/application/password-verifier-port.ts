export interface PasswordVerifier {
  verify(password: string, encodedHash: string): Promise<boolean>;
}
