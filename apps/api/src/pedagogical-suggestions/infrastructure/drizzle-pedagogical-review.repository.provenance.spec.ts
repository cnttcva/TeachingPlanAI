import type {
  EducationPlanDigitalCompetencyComponentCandidate,
  EducationPlanPedagogicalSuggestion,
} from '@teaching-plan-ai/contracts';

import {
  decodeDigitalCompetencyReviewCandidate,
  digitalCompetencyReviewProvenanceKey,
  encodeDigitalCompetencyReviewCandidate,
} from './drizzle-pedagogical-review.repository';

const candidate: EducationPlanDigitalCompetencyComponentCandidate = {
  domainCode: '1',
  domainName: 'Khai thác dữ liệu và thông tin',
  componentCode: '1.1',
  componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
  score: 30,
  matchedKeywords: ['tìm kiếm'],
  subjectPriorityMatched: true,
  matchedRequiredConditions: [],
  requiredConditions: ['Học sinh trực tiếp thực hiện hành động số.'],
  exclusionCases: [],
  suggestedEvidence: ['Danh sách nguồn.'],
  representativeExample: 'Học sinh tìm kiếm thông tin.',
  sourceReference: 'THCS-v1.0',
  indicators: [],
};

const suggestion: EducationPlanPedagogicalSuggestion = {
  candidate,
  digitalCompetencyComponentId: '10000000-0000-4000-8000-000000000001',
  subjectRequirementRefs: ['TH6-A1-R1', 'TH6-A1-R2'],
  suggestedTarget: {
    kind: 'PL3_DISTRIBUTION',
    distributionIndex: 2,
    lessonNameSnapshot: 'Bài 3. Tìm kiếm thông tin',
  },
  integrationSuggestion: 'A',
  learningActivity: 'B',
  studentDigitalAction: 'C',
  productEvidence: 'D',
  assessmentSuggestion: 'E',
  rationale: 'F',
};

describe('Digital Competency review candidate provenance envelope', () => {
  it('persists canonical component identity and exact YCCD refs without changing candidate fields', () => {
    const encoded = encodeDigitalCompetencyReviewCandidate(suggestion);

    expect(encoded).toMatchObject(candidate);
    expect(encoded[digitalCompetencyReviewProvenanceKey]).toEqual({
      version: 'DIGITAL_COMPETENCY_OPPORTUNITY_V1',
      digitalCompetencyComponentId: suggestion.digitalCompetencyComponentId,
      subjectRequirementRefs: suggestion.subjectRequirementRefs,
    });
  });

  it('strips technical provenance from the public review candidate contract', () => {
    const encoded = encodeDigitalCompetencyReviewCandidate(suggestion);

    expect(decodeDigitalCompetencyReviewCandidate(encoded)).toEqual(candidate);
  });

  it('keeps legacy review candidates backward compatible', () => {
    expect(decodeDigitalCompetencyReviewCandidate(candidate)).toEqual(candidate);
  });

  it('fails closed when a generated review suggestion has no deterministic provenance', () => {
    const legacySuggestion: EducationPlanPedagogicalSuggestion = {
      candidate,
      suggestedTarget: suggestion.suggestedTarget,
      integrationSuggestion: 'A',
      learningActivity: 'B',
      studentDigitalAction: 'C',
      productEvidence: 'D',
      assessmentSuggestion: 'E',
      rationale: 'F',
    };

    expect(() => encodeDigitalCompetencyReviewCandidate(legacySuggestion)).toThrow(
      'Generated Digital Competency review suggestion is missing deterministic provenance.',
    );
  });
});
