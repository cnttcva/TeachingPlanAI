import type {
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalSuggestionResult,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  EducationPlanFinalizationPendingReviewsError,
  EducationPlanPedagogicalReviewPlanFinalizedError,
  EducationPlanPedagogicalReviewService,
  EducationPlanPedagogicalReviewValidationError,
} from './education-plan-pedagogical-review.service';
import type {
  EducationPlanPedagogicalReviewRepository,
  EducationPlanPedagogicalReviewRepositoryFinalizeResult,
  EducationPlanPedagogicalReviewRepositoryRunResult,
  ReadEducationPlanPedagogicalReviewGenerationContextResult,
} from './pedagogical-review.repository-port';
import type { DrizzlePedagogicalReviewRepository } from '../infrastructure/drizzle-pedagogical-review.repository';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const planId = '20000000-0000-4000-8000-000000000001';
const reviewId = '30000000-0000-4000-8000-000000000001';

const run: EducationPlanPedagogicalReviewRun = {
  id: '40000000-0000-4000-8000-000000000001',
  planRevision: 3,
  status: 'INSUFFICIENT_BASIS',
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  mappingRules: [],
  createdAt: '2026-08-10T00:00:00.000Z',
  suggestions: [],
};

const insufficient: EducationPlanPedagogicalSuggestionResult = {
  status: 'INSUFFICIENT_BASIS',
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  mappingRules: [],
  suggestions: [],
};

const generationContext: ReadEducationPlanPedagogicalReviewGenerationContextResult = {
  kind: 'OK',
  value: {
    subjectName: 'Tin học',
    gradeLevel: 6,
    contentText: 'Nội dung đã lưu.',
    conditions: {
      internetAccess: 'STABLE',
      studentDeviceAccess: 'SHARED',
      teacherDeviceAvailable: true,
      classroomDisplayAvailable: true,
      computerLabAvailable: false,
      studentDigitalReadiness: 'MIXED',
      classSize: 40,
      additionalNotes: '',
    },
  },
};

function createRepository(
  runResult: EducationPlanPedagogicalReviewRepositoryRunResult = {
    kind: 'OK',
    value: run,
  },
  finalizeResult: EducationPlanPedagogicalReviewRepositoryFinalizeResult = {
    kind: 'PLAN_FINALIZED',
  },
): EducationPlanPedagogicalReviewRepository {
  return {
    async readGenerationContext() {
      return generationContext;
    },

    async persistGeneratedRun() {
      return runResult;
    },

    async readLatest() {
      return runResult;
    },

    async updateReview() {
      return runResult;
    },

    async finalize() {
      return finalizeResult;
    },
  };
}

function createService(
  repository: EducationPlanPedagogicalReviewRepository,
): EducationPlanPedagogicalReviewService {
  return new EducationPlanPedagogicalReviewService(
    repository as unknown as DrizzlePedagogicalReviewRepository,
  );
}

describe('EducationPlanPedagogicalReviewService', () => {
  it('captures persisted generation context before AI generation', async () => {
    const service = createService(createRepository());

    await expect(service.captureGenerationContext(principal, planId)).resolves.toEqual(
      generationContext.value,
    );
  });

  it('persists an insufficient-basis review run', async () => {
    const service = createService(createRepository());

    await expect(
      service.persistGeneratedResult(principal, planId, generationContext.value, insufficient),
    ).resolves.toEqual(run);
  });

  it('rejects blank teacher edits', async () => {
    const service = createService(createRepository());

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'EDIT',
        integrationSuggestion: ' ',
        learningActivity: 'A',
        studentDigitalAction: 'B',
        productEvidence: 'C',
        assessmentSuggestion: 'D',
        rationale: 'E',
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewValidationError);
  });

  it('rejects decision requests with extra fields', async () => {
    const service = createService(createRepository());

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
        rationale: 'not allowed',
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewValidationError);
  });

  it('blocks generation preflight for finalized plans', async () => {
    const repository = createRepository();
    repository.readGenerationContext = async () => ({
      kind: 'PLAN_FINALIZED',
    });

    const service = createService(repository);

    await expect(service.captureGenerationContext(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanPedagogicalReviewPlanFinalizedError,
    );
  });

  it('requires all generated suggestions to be decided before finalization', async () => {
    const service = createService(
      createRepository(
        {
          kind: 'OK',
          value: run,
        },
        {
          kind: 'PENDING_REVIEWS',
        },
      ),
    );

    await expect(service.finalize(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanFinalizationPendingReviewsError,
    );
  });
});
