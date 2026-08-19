import type { AuthenticatedPrincipal } from '../../authentication/application/authenticated-principal';
import { findMappedAiEducationRequirement } from '../../ai-education-suggestions/application/ai-education-knowledge';
import {
  Pl3EducationPlanExportInvalidStateError,
  Pl3EducationPlanExportNotFinalizedError,
  Pl3EducationPlanExportNotFoundError,
  Pl3EducationPlanExportService,
} from './pl3-education-plan-export.service';
import type {
  Pl3EducationPlanExportRepository,
  Pl3EducationPlanExportSource,
} from './pl3-education-plan-export.repository-port';

const planId = '11111111-1111-4111-8111-111111111111';

const principal: AuthenticatedPrincipal = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  schoolUnitMembershipId: '44444444-4444-4444-8444-444444444444',
  schoolUnitId: '55555555-5555-4555-8555-555555555555',
};

const source: Pl3EducationPlanExportSource = {
  schoolName: 'Trường THCS Chu Văn An',
  teacherName: 'Giáo viên Development',
  plan: {
    academicYear: '2026-2027',
    subjectName: 'Tin học',
    gradeLevel: 6,
    subjectGroupName: 'Tổ Toán - Tin',
    signingPlace: 'Ea Kar',
    signingDate: '2026-08-12',
    status: 'FINALIZED',
    revision: 5,
    structuredContent: {
      schemaVersion: 'PL3/v1',
      distribution: [
        {
          lessonName: 'Bài 1. Tìm kiếm thông tin số',
          periods: 2,
          timing: 'Tuần 1',
          teachingEquipment: 'Máy tính kết nối Internet',
          teachingLocation: 'Phòng máy',
        },
        {
          lessonName: 'Bài 2. Đánh giá nguồn thông tin',
          periods: 2,
          timing: 'Tuần 2',
          teachingEquipment: 'Máy tính kết nối Internet',
          teachingLocation: 'Phòng máy',
        },
      ],
      electiveTopics: [],
      otherDuties: ['Bồi dưỡng học sinh giỏi'],
    },
  },
  digitalReview: {
    planRevision: 4,
    status: 'SUGGESTIONS_GENERATED',
    suggestions: [
      {
        candidate: {
          componentCode: '1.1',
          componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
          indicators: [{ code: '1.1.TC1a' }, { code: '1.1.TC1b' }],
        },
        target: {
          kind: 'PL3_DISTRIBUTION',
          distributionIndex: 0,
          lessonNameSnapshot: 'Bài 1. Tìm kiếm thông tin số',
        },
        integrationSuggestion: 'Tích hợp hoạt động tìm kiếm thông tin số.',
        learningActivity: 'Học sinh thực hành tìm kiếm theo từ khóa.',
        studentDigitalAction: 'Học sinh trực tiếp nhập từ khóa và lọc kết quả.',
        productEvidence: 'Danh sách từ khóa và ba nguồn đã lọc.',
        assessmentSuggestion: 'Đánh giá quy trình tìm kiếm và sản phẩm.',
        rationale: 'Hoạt động phù hợp với mục tiêu bài học.',
        decision: 'ACCEPTED',
      },
      {
        candidate: {
          componentCode: '2.1',
          componentName: 'Tương tác thông qua công nghệ số',
          indicators: [{ code: '2.1.TC1a' }],
        },
        target: null,
        integrationSuggestion: 'Không sử dụng.',
        learningActivity: 'Không sử dụng.',
        studentDigitalAction: 'Không sử dụng.',
        productEvidence: 'Không sử dụng.',
        assessmentSuggestion: 'Không sử dụng.',
        rationale: 'Không sử dụng.',
        decision: 'REJECTED',
      },
    ],
  },
  aiEducationReview: null,
};

function createHarness(value: Pl3EducationPlanExportSource | null = source) {
  const readSource = jest.fn().mockResolvedValue(value);

  const repository: Pl3EducationPlanExportRepository = {
    readSource,
  };

  return {
    service: new Pl3EducationPlanExportService(repository),
    readSource,
  };
}

describe('Pl3EducationPlanExportService', () => {
  it('maps a finalized PL III plan and only teacher-accepted integrations', async () => {
    const harness = createHarness();

    const document = await harness.service.buildDocument(principal, planId);

    expect(harness.readSource).toHaveBeenCalledWith({
      educationPlanId: planId,
      schoolUnitId: principal.schoolUnitId,
      ownerMembershipId: principal.schoolUnitMembershipId,
      userId: principal.userId,
    });

    expect(document).toEqual({
      schoolName: 'Trường THCS Chu Văn An',
      subjectGroupName: 'Tổ Toán - Tin',
      teacherName: 'Giáo viên Development',
      subjectName: 'Tin học',
      className: '6',
      academicYear: '2026 - 2027',
      distribution: source.plan.structuredContent?.distribution,
      electiveTopics: [],
      otherDuties: ['Bồi dưỡng học sinh giỏi'],
      approvedDigitalIntegrations: [
        {
          distributionIndex: 0,
          lessonName: 'Bài 1. Tìm kiếm thông tin số',
          componentCode: '1.1',
          componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
          indicatorCodes: ['1.1.TC1a', '1.1.TC1b'],
          integrationSuggestion: 'Tích hợp hoạt động tìm kiếm thông tin số.',
          learningActivity: 'Học sinh thực hành tìm kiếm theo từ khóa.',
          studentDigitalAction: 'Học sinh trực tiếp nhập từ khóa và lọc kết quả.',
          productEvidence: 'Danh sách từ khóa và ba nguồn đã lọc.',
          assessmentSuggestion: 'Đánh giá quy trình tìm kiếm và sản phẩm.',
          rationale: 'Hoạt động phù hợp với mục tiêu bài học.',
        },
      ],
      approvedAiEducationIntegrations: [],
      signingPlace: 'Ea Kar',
      signingDateText: 'ngày 12 tháng 8 năm 2026',
    });
  });

  it('exports only ACCEPTED AI Education integrations and keeps AI review optional', async () => {
    const aiRequirement = findMappedAiEducationRequirement('6.A3.3');

    if (aiRequirement === null) {
      throw new Error('Expected canonical 6.A3.3 requirement.');
    }

    const acceptedCandidate = {
      kind: 'AI_EDUCATION' as const,
      frameworkVersion: '2422/2026' as const,
      requirementId: 'AI-2422-6.A3.3',
      requirementCode: aiRequirement.requirementCode,
      requirementText: aiRequirement.requirementText,
      componentCode: aiRequirement.componentCode,
      componentName: aiRequirement.componentName,
      gradeLevel: aiRequirement.gradeLevel,
      sourceReference: aiRequirement.sourceReference,
      sourcePageFrom: aiRequirement.sourcePageFrom,
      sourcePageTo: aiRequirement.sourcePageTo,
      basis: {
        subjectRequirementRefs: ['SR-TH6-D1-02'],
        contentAnchors: ['Bài 1. Tìm kiếm thông tin số'],
        activityAnchors: ['TEACHER_CONFIRMED_AI_CONTEXT'],
        ruleIds: ['AI-MAP-001'],
      },
    };

    const harness = createHarness({
      ...source,
      aiEducationReview: {
        planRevision: 4,
        status: 'SUGGESTIONS_GENERATED',
        frameworkVersion: '2422/2026',
        suggestions: [
          {
            candidate: acceptedCandidate,
            target: {
              kind: 'PL3_DISTRIBUTION',
              distributionIndex: 0,
              lessonNameSnapshot: 'Bài 1. Tìm kiếm thông tin số',
            },
            integrationSuggestion: 'Tích hợp bảo vệ dữ liệu cá nhân khi sử dụng AI.',
            learningActivity: 'Phân loại thông tin có thể và không thể chia sẻ cho công cụ AI.',
            studentAction: 'Giải thích lựa chọn mà không cung cấp dữ liệu cá nhân thật.',
            productEvidence: 'Phiếu phân loại thông tin an toàn.',
            assessmentSuggestion: 'Nhận xét quá trình và sản phẩm học tập.',
            rationale: 'Địa chỉ tích hợp đã được giáo viên xác nhận.',
            safetyEthicsNote: 'Không yêu cầu tài khoản trả phí hoặc dữ liệu cá nhân thật.',
            decision: 'ACCEPTED',
          },
          {
            candidate: acceptedCandidate,
            target: {
              kind: 'PL3_DISTRIBUTION',
              distributionIndex: 0,
              lessonNameSnapshot: 'Bài 1. Tìm kiếm thông tin số',
            },
            integrationSuggestion: 'Đang chờ duyệt.',
            learningActivity: 'Đang chờ duyệt.',
            studentAction: 'Đang chờ duyệt.',
            productEvidence: 'Đang chờ duyệt.',
            assessmentSuggestion: 'Đang chờ duyệt.',
            rationale: 'Đang chờ duyệt.',
            safetyEthicsNote: 'Đang chờ duyệt.',
            decision: 'PENDING',
          },
          {
            candidate: acceptedCandidate,
            target: null,
            integrationSuggestion: 'Đã bỏ qua.',
            learningActivity: 'Đã bỏ qua.',
            studentAction: 'Đã bỏ qua.',
            productEvidence: 'Đã bỏ qua.',
            assessmentSuggestion: 'Đã bỏ qua.',
            rationale: 'Đã bỏ qua.',
            safetyEthicsNote: 'Đã bỏ qua.',
            decision: 'REJECTED',
          },
        ],
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).resolves.toEqual(
      expect.objectContaining({
        approvedAiEducationIntegrations: [
          expect.objectContaining({
            distributionIndex: 0,
            requirementCode: '6.A3.3',
            requirementText: aiRequirement.requirementText,
            componentCode: 'NLa',
            productEvidence: 'Phiếu phân loại thông tin an toàn.',
          }),
        ],
      }),
    );
  });

  it('ignores a stale AI Education review without blocking PL III export', async () => {
    const harness = createHarness({
      ...source,
      aiEducationReview: {
        planRevision: 3,
        status: 'SUGGESTIONS_GENERATED',
        frameworkVersion: '2422/2026',
        suggestions: [],
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).resolves.toEqual(
      expect.objectContaining({
        approvedAiEducationIntegrations: [],
      }),
    );
  });

  it('maps persisted administrative metadata into the PL III document', async () => {
    const harness = createHarness({
      ...source,
      plan: {
        ...source.plan,
        subjectGroupName: ' Tổ Khoa học xã hội ',
        signingPlace: ' Ea Kar ',
        signingDate: '2026-08-12',
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).resolves.toEqual(
      expect.objectContaining({
        subjectGroupName: 'Tổ Khoa học xã hội',
        signingPlace: 'Ea Kar',
        signingDateText: 'ngày 12 tháng 8 năm 2026',
      }),
    );
  });

  it('fails closed when finalized administrative metadata is incomplete', async () => {
    for (const plan of [
      { ...source.plan, subjectGroupName: null },
      { ...source.plan, signingPlace: null },
      { ...source.plan, signingDate: null },
    ]) {
      const harness = createHarness({
        ...source,
        plan,
      });

      await expect(harness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
        Pl3EducationPlanExportInvalidStateError,
      );
    }
  });

  it('does not invent digital integrations for an insufficient-basis review', async () => {
    const harness = createHarness({
      ...source,
      digitalReview: {
        planRevision: 4,
        status: 'INSUFFICIENT_BASIS',
        suggestions: [],
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).resolves.toEqual(
      expect.objectContaining({
        approvedDigitalIntegrations: [],
      }),
    );
  });

  it('requires FINALIZED plan state', async () => {
    const harness = createHarness({
      ...source,
      plan: {
        ...source.plan,
        status: 'DRAFT',
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
      Pl3EducationPlanExportNotFinalizedError,
    );
  });

  it('requires the review revision immediately preceding finalization', async () => {
    const harness = createHarness({
      ...source,
      digitalReview: {
        ...source.digitalReview!,
        planRevision: 3,
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
      Pl3EducationPlanExportInvalidStateError,
    );
  });

  it('fails closed when an ACCEPTED target no longer matches PL III', async () => {
    const harness = createHarness({
      ...source,
      digitalReview: {
        ...source.digitalReview!,
        suggestions: [
          {
            ...source.digitalReview!.suggestions[0]!,
            target: {
              kind: 'PL3_DISTRIBUTION',
              distributionIndex: 1,
              lessonNameSnapshot: 'Bài 1. Tìm kiếm thông tin số',
            },
          },
        ],
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
      Pl3EducationPlanExportInvalidStateError,
    );
  });

  it('fails closed when persisted candidate export metadata is malformed', async () => {
    const harness = createHarness({
      ...source,
      digitalReview: {
        ...source.digitalReview!,
        suggestions: [
          {
            ...source.digitalReview!.suggestions[0]!,
            candidate: {
              componentCode: '1.1',
              componentName: 'Thành phần không có chỉ báo',
              indicators: [],
            },
          },
        ],
      },
    });

    await expect(harness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
      Pl3EducationPlanExportInvalidStateError,
    );
  });

  it('maps missing source and invalid UUID to not-found without leaking tenant scope', async () => {
    const missingHarness = createHarness(null);

    await expect(missingHarness.service.buildDocument(principal, planId)).rejects.toBeInstanceOf(
      Pl3EducationPlanExportNotFoundError,
    );

    const invalidHarness = createHarness();

    await expect(
      invalidHarness.service.buildDocument(principal, 'not-a-uuid'),
    ).rejects.toBeInstanceOf(Pl3EducationPlanExportNotFoundError);

    expect(invalidHarness.readSource).not.toHaveBeenCalled();
  });
});
