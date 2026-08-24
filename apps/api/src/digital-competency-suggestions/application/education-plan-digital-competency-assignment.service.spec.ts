import type {
  EducationPlanDigitalCompetencyAssignment,
  EducationPlanDigitalCompetencyAssignmentList,
  EducationPlanDigitalCompetencyAssignmentOptionList,
} from '@teaching-plan-ai/contracts';

import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import type { EducationPlanDigitalCompetencyAssignmentRepository } from './education-plan-digital-competency-assignment.repository-port';
import {
  EducationPlanDigitalCompetencyAssignmentConflictError,
  EducationPlanDigitalCompetencyAssignmentNotFoundError,
  EducationPlanDigitalCompetencyAssignmentService,
  EducationPlanDigitalCompetencyAssignmentsNotFoundError,
  EducationPlanDigitalCompetencyAssignmentStaleError,
  EducationPlanDigitalCompetencyAssignmentValidationError,
} from './education-plan-digital-competency-assignment.service';

const principal: AuthenticatedPrincipal = {
  sessionId: '10000000-0000-4000-8000-000000000001',
  userId: '10000000-0000-4000-8000-000000000002',
  schoolUnitMembershipId: '10000000-0000-4000-8000-000000000003',
  schoolUnitId: '10000000-0000-4000-8000-000000000004',
};

const planId = '20000000-0000-4000-8000-000000000001';
const assignmentId = '30000000-0000-4000-8000-000000000001';
const componentId = '40000000-0000-4000-8000-000000000001';

const assignment: EducationPlanDigitalCompetencyAssignment = {
  id: assignmentId,
  educationPlanId: planId,
  planRevision: 7,
  target: {
    kind: 'PL3_DISTRIBUTION',
    distributionIndex: 2,
    lessonNameSnapshot: 'Bài 3. Trao đổi thông tin số',
  },
  digitalCompetencyComponentId: componentId,
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  componentCode: '1.1',
  componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
  origin: 'TEACHER_MANUAL',
  state: 'ACTIVE',
  subjectRequirementRefs: [],
  sourceReviewId: null,
  sourceReviewRevision: null,
  integrationSuggestion: 'Tìm kiếm và chọn thông tin phù hợp.',
  learningActivity: 'Học sinh thực hiện nhiệm vụ tìm kiếm có tiêu chí.',
  studentDigitalAction: 'Tìm kiếm, so sánh và lưu nguồn phù hợp.',
  productEvidence: 'Phiếu ghi nguồn và kết quả lựa chọn.',
  assessmentSuggestion: 'Đánh giá bằng bảng kiểm ngắn.',
  rationale: 'Hoạt động phù hợp trực tiếp với nhiệm vụ học tập.',
  safetyEthicsNote: null,
  revision: 1,
  createdAt: '2026-08-24T05:00:00.000Z',
  updatedAt: '2026-08-24T05:00:00.000Z',
  removedAt: null,
};

const listResult: EducationPlanDigitalCompetencyAssignmentList = {
  educationPlanId: planId,
  planRevision: 7,
  assignmentPlanRevision: 7,
  assignments: [assignment],
};

const optionList: EducationPlanDigitalCompetencyAssignmentOptionList = {
  educationPlanId: planId,
  planRevision: 7,
  frameworkVersion: '1.0',
  gradeBand: '6-7',
  proficiencyLevel: 'TC1',
  options: [
    {
      digitalCompetencyComponentId: componentId,
      componentCode: '1.1',
      componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
    },
  ],
};

const createRequest = {
  target: assignment.target,
  digitalCompetencyComponentId: componentId,
  integrationSuggestion: assignment.integrationSuggestion,
  learningActivity: assignment.learningActivity,
  studentDigitalAction: assignment.studentDigitalAction,
  productEvidence: assignment.productEvidence,
  assessmentSuggestion: assignment.assessmentSuggestion,
  rationale: assignment.rationale,
  safetyEthicsNote: null,
};

const updateRequest = {
  expectedRevision: 1,
  integrationSuggestion: 'Điều chỉnh gợi ý.',
  learningActivity: assignment.learningActivity,
  studentDigitalAction: assignment.studentDigitalAction,
  productEvidence: assignment.productEvidence,
  assessmentSuggestion: assignment.assessmentSuggestion,
  rationale: assignment.rationale,
  safetyEthicsNote: null,
};

interface Harness {
  readonly listActiveOwnedAssignments: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['listActiveOwnedAssignments']
  >;
  readonly listManualOptions: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['listManualOptions']
  >;
  readonly createManualAssignment: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['createManualAssignment']
  >;
  readonly updateAssignment: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['updateAssignment']
  >;
  readonly removeAssignment: jest.MockedFunction<
    EducationPlanDigitalCompetencyAssignmentRepository['removeAssignment']
  >;
  readonly service: EducationPlanDigitalCompetencyAssignmentService;
}

function createHarness(): Harness {
  const listActiveOwnedAssignments: Harness['listActiveOwnedAssignments'] = jest.fn();
  const listManualOptions: Harness['listManualOptions'] = jest.fn();
  const createManualAssignment: Harness['createManualAssignment'] = jest.fn();
  const updateAssignment: Harness['updateAssignment'] = jest.fn();
  const removeAssignment: Harness['removeAssignment'] = jest.fn();

  const repository: EducationPlanDigitalCompetencyAssignmentRepository = {
    listActiveOwnedAssignments,
    listManualOptions,
    createManualAssignment,
    updateAssignment,
    removeAssignment,
  };

  return {
    listActiveOwnedAssignments,
    listManualOptions,
    createManualAssignment,
    updateAssignment,
    removeAssignment,
    service: new EducationPlanDigitalCompetencyAssignmentService(repository),
  };
}

describe('EducationPlanDigitalCompetencyAssignmentService', () => {
  it('fails closed for an invalid plan UUID before repository access', async () => {
    const harness = createHarness();

    await expect(harness.service.listActive(principal, 'not-a-uuid')).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyAssignmentsNotFoundError,
    );

    expect(harness.listActiveOwnedAssignments).not.toHaveBeenCalled();
  });

  it('passes the exact SchoolUnit and owner membership scope when listing active assignments', async () => {
    const harness = createHarness();
    harness.listActiveOwnedAssignments.mockResolvedValue(listResult);

    await expect(harness.service.listActive(principal, planId)).resolves.toEqual(listResult);

    expect(harness.listActiveOwnedAssignments).toHaveBeenCalledTimes(1);
    expect(harness.listActiveOwnedAssignments).toHaveBeenCalledWith({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('returns canonical manual options through the owner-scoped repository', async () => {
    const harness = createHarness();
    harness.listManualOptions.mockResolvedValue({
      kind: 'OK',
      value: optionList,
    });

    await expect(harness.service.listManualOptions(principal, planId)).resolves.toEqual(optionList);

    expect(harness.listManualOptions).toHaveBeenCalledWith({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
  });

  it('validates a manual create request before repository mutation', async () => {
    const harness = createHarness();

    await expect(
      harness.service.createManual(principal, planId, {
        ...createRequest,
        unexpected: true,
      }),
    ).rejects.toBeInstanceOf(EducationPlanDigitalCompetencyAssignmentValidationError);

    expect(harness.createManualAssignment).not.toHaveBeenCalled();
  });

  it('creates a manual assignment with exact principal scope and validated request', async () => {
    const harness = createHarness();
    harness.createManualAssignment.mockResolvedValue({
      kind: 'OK',
      value: assignment,
    });

    await expect(harness.service.createManual(principal, planId, createRequest)).resolves.toEqual(
      assignment,
    );

    expect(harness.createManualAssignment).toHaveBeenCalledTimes(1);

    const [scope, request, now] = harness.createManualAssignment.mock.calls[0] ?? [];

    expect(scope).toEqual({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
    expect(request).toEqual(createRequest);
    expect(now).toBeInstanceOf(Date);
  });

  it('maps duplicate active create to a conflict error', async () => {
    const harness = createHarness();
    harness.createManualAssignment.mockResolvedValue({
      kind: 'CONFLICT',
    });

    await expect(
      harness.service.createManual(principal, planId, createRequest),
    ).rejects.toBeInstanceOf(EducationPlanDigitalCompetencyAssignmentConflictError);
  });

  it('updates only through a valid assignment UUID and optimistic revision request', async () => {
    const harness = createHarness();
    harness.updateAssignment.mockResolvedValue({
      kind: 'OK',
      value: {
        ...assignment,
        integrationSuggestion: updateRequest.integrationSuggestion,
        learningActivity: updateRequest.learningActivity,
        studentDigitalAction: updateRequest.studentDigitalAction,
        productEvidence: updateRequest.productEvidence,
        assessmentSuggestion: updateRequest.assessmentSuggestion,
        rationale: updateRequest.rationale,
        safetyEthicsNote: updateRequest.safetyEthicsNote,
        revision: 2,
      },
    });

    await expect(
      harness.service.update(principal, planId, assignmentId, updateRequest),
    ).resolves.toMatchObject({
      id: assignmentId,
      revision: 2,
      integrationSuggestion: updateRequest.integrationSuggestion,
    });

    expect(harness.updateAssignment).toHaveBeenCalledTimes(1);
    const [scope, id, request, now] = harness.updateAssignment.mock.calls[0] ?? [];
    expect(scope).toEqual({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
    });
    expect(id).toBe(assignmentId);
    expect(request).toEqual(updateRequest);
    expect(now).toBeInstanceOf(Date);
  });

  it('rejects an invalid assignment UUID before update repository access', async () => {
    const harness = createHarness();

    await expect(
      harness.service.update(principal, planId, 'bad-id', updateRequest),
    ).rejects.toBeInstanceOf(EducationPlanDigitalCompetencyAssignmentNotFoundError);

    expect(harness.updateAssignment).not.toHaveBeenCalled();
  });

  it('maps optimistic concurrency failure to stale error', async () => {
    const harness = createHarness();
    harness.updateAssignment.mockResolvedValue({
      kind: 'ASSIGNMENT_CHANGED',
    });

    await expect(
      harness.service.update(principal, planId, assignmentId, updateRequest),
    ).rejects.toBeInstanceOf(EducationPlanDigitalCompetencyAssignmentStaleError);
  });

  it('soft-removes through an optimistic revision request', async () => {
    const harness = createHarness();
    const removedAssignment: EducationPlanDigitalCompetencyAssignment = {
      ...assignment,
      state: 'REMOVED',
      revision: 2,
      removedAt: '2026-08-24T05:05:00.000Z',
    };
    harness.removeAssignment.mockResolvedValue({
      kind: 'OK',
      value: removedAssignment,
    });

    await expect(
      harness.service.remove(principal, planId, assignmentId, {
        expectedRevision: 1,
      }),
    ).resolves.toEqual(removedAssignment);

    expect(harness.removeAssignment).toHaveBeenCalledTimes(1);
  });

  it('maps an owner-scoped plan miss to not found', async () => {
    const harness = createHarness();
    harness.listActiveOwnedAssignments.mockResolvedValue(null);

    await expect(harness.service.listActive(principal, planId)).rejects.toBeInstanceOf(
      EducationPlanDigitalCompetencyAssignmentsNotFoundError,
    );
  });
});
