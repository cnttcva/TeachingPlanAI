import type { CurrentContext } from './current-context.types';

export interface CurrentContextIdentity {
  readonly schoolUnitMembershipId: string;
  readonly userId: string;
  readonly schoolUnitId: string;
}

export interface CurrentContextRepository {
  /**
   * Transitional Development-only path.
   *
   * This method remains temporarily so the existing HTTP controller can stay
   * unchanged until authenticated endpoint wiring is completed in the next step.
   */
  findCurrentContext(): Promise<CurrentContext | null>;

  /**
   * Authenticated path scoped exclusively by server-derived identity IDs.
   */
  findCurrentContextForIdentity(identity: CurrentContextIdentity): Promise<CurrentContext | null>;
}
