import type { EducationPlanStructuredContent } from '@teaching-plan-ai/contracts';

export interface EducationPlanDocumentSource {
  readonly fileName: string;
  readonly mimeType: string;
  readonly size: number;
  readonly bytes: Uint8Array;
}

export interface EducationPlanDocumentExtraction {
  readonly contentText: string;
  readonly structuredContent: EducationPlanStructuredContent | null;
}

export interface EducationPlanDocumentTextExtractor {
  extract(document: EducationPlanDocumentSource): Promise<EducationPlanDocumentExtraction>;
}
