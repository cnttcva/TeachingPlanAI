import { verifyPasswordWithScrypt } from '@teaching-plan-ai/security';
import { Injectable } from '@nestjs/common';

import type { PasswordVerifier } from '../application/password-verifier-port';

@Injectable()
export class SecurityPasswordVerifier implements PasswordVerifier {
  verify(password: string, encodedHash: string): Promise<boolean> {
    return verifyPasswordWithScrypt(password, encodedHash);
  }
}
