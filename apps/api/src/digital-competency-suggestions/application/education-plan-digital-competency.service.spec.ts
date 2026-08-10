import type {
  EducationPlanConditions,
  EducationPlanDigitalCompetencySuggestionResult,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type {
  EducationPlanDigitalCompetencyRepository,
  EducationPlanDigitalCompetencyRetrievalInput,
  EducationPlanDigitalCompetencySource,
  EducationPlanDigitalCompetencyOwnerScope,
} from './education-plan-digital-competency.repository-port';
import {
  EducationPlanDigitalCompetencyInputIncompleteError,
  EducationPlanDigitalCompetencyNotFoundError,
  EducationPlanDigitalCompetencyService,
  EducationPlanDigitalCompetencyUnsupportedGradeError,
} from './education-plan-digital-competency.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '00000000-0000-4000-8000-000000000001',

  userId: '00000000-0000-4000-8000-000000000002',

  schoolUnitMembershipId: '00000000-0000-4000-8000-000000000003',

  schoolUnitId: '00000000-0000-4000-8000-000000000004',
};

const planId = '00000000-0000-4000-8000-000000000005';

const conditions: EducationPlanConditions = {
  internetAccess: 'STABLE',

  studentDeviceAccess: 'SHARED',

  teacherDeviceAvailable: true,

  classroomDisplayAvailable: true,

  computerLabAvailable: true,

  studentDigitalReadiness: 'MIXED',

  classSize: 42,

  additionalNotes: 'Có phòng máy.',
};

const result: EducationPlanDigitalCompetencySuggestionResult = {
  status: 'CANDIDATES_FOUND',

  frameworkVersion: '1.0',

  gradeBand: '6-7',

  proficiencyLevel: 'TC1',

  mappingRules: ['Teacher approval required.'],

  candidates: [
    {
      domainCode: '1',

      domainName: 'Khai thác dữ liệu và thông tin',

      componentCode: '1.1',

      componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',

      score: 13,

      matchedKeywords: ['tìm kiếm'],

      subjectPriorityMatched: true,

      matchedRequiredConditions: [],

      requiredConditions: ['Học sinh trực tiếp thực hiện hành động số.'],

      exclusionCases: [],

      suggestedEvidence: ['Danh sách từ khóa.'],

      representativeExample: 'Học sinh tìm kiếm nguồn số.',

      sourceReference: 'Canonical THCS source.',

      indicators: [
        {
          code: '1.1.TC1a',

          description: 'Giải thích được nhu cầu thông tin.',

          gradeBand: '6-7',

          proficiencyLevel: 'TC1',

          sourceReference: 'Canonical THCS source.',
        },
      ],
    },
  ],
};

class FakeRepository implements EducationPlanDigitalCompetencyRepository {
  source: EducationPlanDigitalCompetencySource | null = {
    subjectName: 'Tin học',

    gradeLevel: 6,

    contentText: 'Học sinh tìm kiếm và lọc thông tin.',

    conditions,
  };

  readonly readCalls: EducationPlanDigitalCompetencyOwnerScope[] = [];

  readonly retrievalCalls: EducationPlanDigitalCompetencyRetrievalInput[] = [];

  async readOwnedPlan(
    scope: EducationPlanDigitalCompetencyOwnerScope,
  ): Promise<EducationPlanDigitalCompetencySource | null> {
    this.readCalls.push(scope);

    return this.source;
  }

  async retrieveCandidates(
    input: EducationPlanDigitalCompetencyRetrievalInput,
  ): Promise<EducationPlanDigitalCompetencySuggestionResult> {
    this.retrievalCalls.push(input);

    return result;
  }
}

describe('EducationPlanDigitalCompetencyService', () => {
  test('derives tenant and owner scope from authenticated principal', async () => {
    const repository = new FakeRepository();

    const service = new EducationPlanDigitalCompetencyService(repository);

    const actual = await service.getCandidates(principal, planId);

    expect(actual).toEqual(result);

    expect(repository.readCalls).toEqual([
      {
        id: planId,

        schoolUnitId: principal.schoolUnitId,

        ownerMembershipId: principal.schoolUnitMembershipId,
      },
    ]);

    expect(repository.retrievalCalls).toEqual([
      {
        subjectName: 'Tin học',

        gradeLevel: 6,

        contentText: 'Học sinh tìm kiếm và lọc thông tin.',

        conditions,
      },
    ]);
  });

  test('invalid plan id fails closed as not found without repository access', async () => {
    const repository = new FakeRepository();

    const service = new EducationPlanDigitalCompetencyService(repository);

    await expect(service.getCandidates(principal, 'invalid-id')).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyNotFoundError,
    );

    expect(repository.readCalls).toHaveLength(0);

    expect(repository.retrievalCalls).toHaveLength(0);
  });

  test('non-owned or missing plan fails closed', async () => {
    const repository = new FakeRepository();

    repository.source = null;

    const service = new EducationPlanDigitalCompetencyService(repository);

    await expect(service.getCandidates(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyNotFoundError,
    );

    expect(repository.retrievalCalls).toHaveLength(0);
  });

  test('missing content fails before retrieval', async () => {
    const repository = new FakeRepository();

    repository.source = {
      subjectName: 'Tin học',

      gradeLevel: 6,

      contentText: null,

      conditions,
    };

    const service = new EducationPlanDigitalCompetencyService(repository);

    await expect(service.getCandidates(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyInputIncompleteError,
    );

    expect(repository.retrievalCalls).toHaveLength(0);
  });

  test('missing conditions fails before retrieval', async () => {
    const repository = new FakeRepository();

    repository.source = {
      subjectName: 'Tin học',

      gradeLevel: 6,

      contentText: 'Học sinh tìm kiếm thông tin.',

      conditions: null,
    };

    const service = new EducationPlanDigitalCompetencyService(repository);

    await expect(service.getCandidates(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyInputIncompleteError,
    );

    expect(repository.retrievalCalls).toHaveLength(0);
  });

  test('grade outside 6 through 9 fails before retrieval', async () => {
    const repository = new FakeRepository();

    repository.source = {
      subjectName: 'Tin học',

      gradeLevel: 5,

      contentText: 'Học sinh tìm kiếm thông tin.',

      conditions,
    };

    const service = new EducationPlanDigitalCompetencyService(repository);

    await expect(service.getCandidates(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyUnsupportedGradeError,
    );

    expect(repository.retrievalCalls).toHaveLength(0);
  });
});
