export type ApplicationScope = 'web' | 'api' | 'worker';

export type EnvironmentSource = Readonly<Record<string, string | undefined>>;

export interface EnvironmentValidationIssue {
  readonly variable: string;
  readonly message: string;
}
