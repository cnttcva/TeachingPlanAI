export interface EducationPlanDocumentRenderer<TDocument> {
  render(document: TDocument): Promise<Uint8Array>;
}
