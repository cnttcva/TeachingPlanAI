import type { CurrentContextRepository } from './current-context.repository-port';
import type { CurrentContext } from './current-context.types';

export class CurrentContextNotFoundError extends Error {
  constructor() {
    super('Không tìm thấy Current Context đang hoạt động.');

    this.name = 'CurrentContextNotFoundError';
  }
}

export class CurrentContextService {
  constructor(private readonly currentContextRepository: CurrentContextRepository) {}

  async getCurrentContext(): Promise<CurrentContext> {
    const currentContext = await this.currentContextRepository.findCurrentContext();

    if (currentContext === null) {
      throw new CurrentContextNotFoundError();
    }

    return currentContext;
  }
}
