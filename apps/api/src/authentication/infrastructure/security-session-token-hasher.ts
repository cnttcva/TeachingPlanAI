import { hashOpaqueSessionToken, isValidOpaqueSessionToken } from '@teaching-plan-ai/security';
import { Injectable } from '@nestjs/common';

import type { SessionTokenHasher } from '../application/session-token-hasher-port';

@Injectable()
export class SecuritySessionTokenHasher implements SessionTokenHasher {
  hash(token: string): string | null {
    if (!isValidOpaqueSessionToken(token)) {
      return null;
    }

    return hashOpaqueSessionToken(token);
  }
}
