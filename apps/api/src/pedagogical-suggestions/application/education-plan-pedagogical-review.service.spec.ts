import type {
  EducationPlanPedagogicalReviewRun,
  EducationPlanPedagogicalSuggestionResult,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import {
  EducationPlanFinalizationPendingReviewsError,
  EducationPlanPedagogicalReviewAssignmentConflictError,
  EducationPlanPedagogicalReviewPlanFinalizedError,
  EducationPlanPedagogicalReviewService,
  EducationPlanPedagogicalReviewStaleError,
  EducationPlanPedagogicalReviewTargetInvalidError,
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
    planRevision: 3,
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
    distributionTargets: [
      {
        kind: 'PL3_DISTRIBUTION',
        distributionIndex: 0,
        lessonNameSnapshot: 'Bài 1. An toàn số',
      },
    ],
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
        target: null,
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

  it('requires a teacher-confirmed PL III target for ACCEPT', async () => {
    const service = createService(createRepository());

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewValidationError);

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: -1,
          lessonNameSnapshot: 'Bài 1',
        },
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewValidationError);
  });

  it('passes the exact teacher-confirmed target to the repository', async () => {
    const updateReview = jest.fn().mockResolvedValue({
      kind: 'OK',
      value: run,
    });

    const repository = createRepository();
    repository.updateReview = updateReview;

    const service = createService(repository);

    await service.updateReview(principal, planId, reviewId, {
      action: 'ACCEPT',
      target: {
        kind: 'PL3_DISTRIBUTION',
        distributionIndex: 2,
        lessonNameSnapshot: 'Bài 3. An toàn số',
      },
    });

    expect(updateReview).toHaveBeenCalledWith(
      {
        educationPlanId: planId,
        schoolUnitId: principal.schoolUnitId,
        ownerMembershipId: principal.schoolUnitMembershipId,
      },
      reviewId,
      {
        action: 'ACCEPT',
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 2,
          lessonNameSnapshot: 'Bài 3. An toàn số',
        },
      },
      expect.any(Date),
    );
  });

  it('preserves the selected PL III target when teacher edits pedagogical content', async () => {
    const updateReview = jest.fn().mockResolvedValue({
      kind: 'OK',
      value: run,
    });

    const repository = createRepository();
    repository.updateReview = updateReview;

    const service = createService(repository);
    const target = {
      kind: 'PL3_DISTRIBUTION' as const,
      distributionIndex: 0,
      lessonNameSnapshot: 'Bài 1. An toàn số',
    };

    await service.updateReview(principal, planId, reviewId, {
      action: 'EDIT',
      target,
      integrationSuggestion: 'A',
      learningActivity: 'B',
      studentDigitalAction: 'C',
      productEvidence: 'D',
      assessmentSuggestion: 'E',
      rationale: 'F',
    });

    expect(updateReview).toHaveBeenCalledWith(
      {
        educationPlanId: planId,
        schoolUnitId: principal.schoolUnitId,
        ownerMembershipId: principal.schoolUnitMembershipId,
      },
      reviewId,
      {
        action: 'EDIT',
        target,
        integrationSuggestion: 'A',
        learningActivity: 'B',
        studentDigitalAction: 'C',
        productEvidence: 'D',
        assessmentSuggestion: 'E',
        rationale: 'F',
      },
      expect.any(Date),
    );
  });

  it('maps repository target mismatch to the dedicated application error', async () => {
    const repository = createRepository();

    repository.updateReview = async () => ({
      kind: 'REVIEW_TARGET_INVALID',
    });

    const service = createService(repository);

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 0,
          lessonNameSnapshot: 'Bài không còn tồn tại',
        },
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewTargetInvalidError);
  });

  it('fails closed when persisted deterministic provenance cannot support AI ACCEPT', async () => {
    const repository = createRepository();

    repository.updateReview = async () => ({
      kind: 'REVIEW_PROVENANCE_INVALID',
    });

    const service = createService(repository);

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 0,
          lessonNameSnapshot: 'Bài 1. An toàn số',
        },
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewStaleError);
  });

  it('maps an atomic AI assignment conflict to the dedicated application error', async () => {
    const repository = createRepository();

    repository.updateReview = async () => ({
      kind: 'ASSIGNMENT_CONFLICT',
    });

    const service = createService(repository);

    await expect(
      service.updateReview(principal, planId, reviewId, {
        action: 'ACCEPT',
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 0,
          lessonNameSnapshot: 'Bài 1. An toàn số',
        },
      }),
    ).rejects.toBeInstanceOf(EducationPlanPedagogicalReviewAssignmentConflictError);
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
