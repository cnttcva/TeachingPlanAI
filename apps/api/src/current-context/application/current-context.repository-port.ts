import type { CurrentContext } from './current-context.types';

export interface CurrentContextIdentity {
  readonly schoolUnitMembershipId: string;
  readonly userId: string;
  readonly schoolUnitId: string;
}

export interface CurrentContextRepository {
  findCurrentContextForIdentity(identity: CurrentContextIdentity): Promise<CurrentContext | null>;
}
