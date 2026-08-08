import { generateOpaqueSessionToken } from '@teaching-plan-ai/security';
import { Injectable } from '@nestjs/common';

import type { SessionTokenGenerator } from '../application/session-token-generator-port';

@Injectable()
export class SecuritySessionTokenGenerator implements SessionTokenGenerator {
  generate(): string {
    return generateOpaqueSessionToken();
  }
}
