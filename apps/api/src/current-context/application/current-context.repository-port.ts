import type { CurrentContext } from './current-context.types';

export interface CurrentContextRepository {
  findCurrentContext(): Promise<CurrentContext | null>;
}
