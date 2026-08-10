import type { PedagogicalSuggestionGenerator } from './pedagogical-suggestion-generator-port';

export interface SchoolUnitPedagogicalSuggestionGeneratorResolver {
  /**
   * Resolve the AI generator for the authenticated SchoolUnit.
   *
   * The schoolUnitId must originate from the authenticated principal,
   * never from an untrusted browser-supplied tenant identifier.
   *
   * null means that the SchoolUnit currently has no usable AI provider.
   */
  resolve(schoolUnitId: string): Promise<PedagogicalSuggestionGenerator | null>;
}
