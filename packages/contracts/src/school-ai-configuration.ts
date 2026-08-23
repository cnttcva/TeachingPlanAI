export type SchoolAiConfigurationProvider = 'GEMINI';

export type SchoolAiConfigurationStatus =
  | 'ACTIVE'
  | 'DISABLED';

export interface SchoolAiConfiguration {
  readonly provider: SchoolAiConfigurationProvider;
  readonly configured: boolean;
  readonly model: string | null;
  readonly status: SchoolAiConfigurationStatus | null;
  readonly revision: number | null;
  readonly updatedAt: string | null;
}

export interface UpdateSchoolAiConfigurationRequest {
  readonly model: string;
  readonly status: SchoolAiConfigurationStatus;
  readonly expectedRevision: number | null;
  readonly apiKey?: string;
}