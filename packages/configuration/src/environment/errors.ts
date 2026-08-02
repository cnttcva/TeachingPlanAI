import type { ApplicationScope, EnvironmentValidationIssue } from './types.js';

export class EnvironmentValidationError extends Error {
  readonly scope: ApplicationScope;

  readonly issues: readonly EnvironmentValidationIssue[];

  constructor(scope: ApplicationScope, issues: readonly EnvironmentValidationIssue[]) {
    const variables = issues
      .map(({ variable }) => variable)
      .filter((variable, index, collection) => collection.indexOf(variable) === index);

    super(`Invalid ${scope} environment configuration: ${variables.join(', ')}`);

    this.name = 'EnvironmentValidationError';
    this.scope = scope;
    this.issues = issues;
  }
}
