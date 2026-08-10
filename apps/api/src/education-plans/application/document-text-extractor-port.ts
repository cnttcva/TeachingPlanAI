export interface EducationPlanDocumentSource {
  readonly fileName: string;
  readonly mimeType: string;
  readonly size: number;
  readonly bytes: Uint8Array;
}

export interface EducationPlanDocumentTextExtractor {
  extract(document: EducationPlanDocumentSource): Promise<string>;
}
