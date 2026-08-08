import type {
  CurrentContextIdentity,
  CurrentContextRepository,
} from './current-context.repository-port';
import type { CurrentContext } from './current-context.types';

export class CurrentContextNotFoundError extends Error {
  constructor() {
    super('Không tìm thấy Current Context đang hoạt động.');

    this.name = 'CurrentContextNotFoundError';
  }
}

function requireCurrentContext(currentContext: CurrentContext | null): CurrentContext {
  if (currentContext === null) {
    throw new CurrentContextNotFoundError();
  }

  return currentContext;
}

export class CurrentContextService {
  constructor(private readonly currentContextRepository: CurrentContextRepository) {}

  /**
   * Transitional Development path retained until the HTTP controller is
   * switched to SessionResolverService in the next integration step.
   */
  async getCurrentContext(): Promise<CurrentContext> {
    const currentContext = await this.currentContextRepository.findCurrentContext();

    return requireCurrentContext(currentContext);
  }

  async getCurrentContextForIdentity(identity: CurrentContextIdentity): Promise<CurrentContext> {
    const currentContext =
      await this.currentContextRepository.findCurrentContextForIdentity(identity);

    return requireCurrentContext(currentContext);
  }
}
