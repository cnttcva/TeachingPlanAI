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

export class CurrentContextService {
  constructor(private readonly currentContextRepository: CurrentContextRepository) {}

  async getCurrentContextForIdentity(identity: CurrentContextIdentity): Promise<CurrentContext> {
    const currentContext =
      await this.currentContextRepository.findCurrentContextForIdentity(identity);

    if (currentContext === null) {
      throw new CurrentContextNotFoundError();
    }

    return currentContext;
  }
}
