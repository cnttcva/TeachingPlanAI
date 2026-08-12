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

export class CurrentContextRoleForbiddenError extends Error {
  constructor() {
    super('Authenticated principal does not have a required active role.');
    this.name = 'CurrentContextRoleForbiddenError';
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

  async requireAnyActiveRoleForIdentity(
    identity: CurrentContextIdentity,
    allowedRoleCodes: readonly string[],
  ): Promise<CurrentContext> {
    const allowedRoles = allowedRoleCodes
      .map((roleCode) => roleCode.trim())
      .filter((roleCode) => roleCode.length > 0);

    if (allowedRoles.length === 0) {
      throw new CurrentContextRoleForbiddenError();
    }

    const currentContext = await this.getCurrentContextForIdentity(identity);

    if (!currentContext.roles.some((role) => allowedRoles.includes(role.code))) {
      throw new CurrentContextRoleForbiddenError();
    }

    return currentContext;
  }
}
