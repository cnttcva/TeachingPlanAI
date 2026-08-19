import { retrieveEducationPlanAiEducationOpportunities } from './education-plan-ai-education.service';

describe('AI Education deterministic opportunity retrieval', () => {
  it('retrieves reviewed Tin học 6 mappings only after exact subject/grade/content matching', () => {
    const result = retrieveEducationPlanAiEducationOpportunities({
      subjectName: 'Tin học',
      gradeLevel: 6,
      planRevision: 3,
      distribution: [{ lessonName: 'Bài 3. Chia sẻ thông tin an toàn' }],
    });

    expect(result.status).toBe('CANDIDATES_FOUND');

    if (result.status !== 'CANDIDATES_FOUND') {
      throw new Error('Expected CANDIDATES_FOUND.');
    }

    expect(result.opportunities.map((item) => item.aiRequirement.requirementCode)).toEqual([
      '6.A3.3',
      '6.A3.4',
      '6.B2.1',
    ]);
    expect(result.opportunities.every((item) => item.requiresContextConfirmation)).toBe(true);
    expect(result.opportunities[0]?.subjectRequirementRef).toBe('SR-TH6-D1-02');
  });

  it('deduplicates the same logical lesson when PL III splits it across multiple rows', () => {
    const lessonName = 'Bài 13. Thực hành tổng hợp: Hoàn thiện bài trình chiếu';
    const result = retrieveEducationPlanAiEducationOpportunities({
      subjectName: 'Tin học',
      gradeLevel: 7,
      planRevision: 2,
      distribution: [
        { lessonName },
        { lessonName: 'Kiểm tra đánh giá giữa học kỳ II' },
        { lessonName },
      ],
    });

    expect(result.status).toBe('CANDIDATES_FOUND');

    if (result.status !== 'CANDIDATES_FOUND') {
      throw new Error('Expected CANDIDATES_FOUND.');
    }

    expect(result.opportunities).toHaveLength(1);
    expect(result.opportunities[0]?.aiRequirement.requirementCode).toBe('7.B3.1');
    expect(result.opportunities[0]?.target).toEqual({
      kind: 'PL3_DISTRIBUTION',
      distributionIndex: 0,
      lessonNameSnapshot: lessonName,
    });
  });

  it('does not fuzzy-match a lesson name and fails closed with no relevant opportunity', () => {
    expect(
      retrieveEducationPlanAiEducationOpportunities({
        subjectName: 'Tin học',
        gradeLevel: 6,
        planRevision: 3,
        distribution: [{ lessonName: 'Bài 3. Chia sẻ thông tin an toàn nâng cao' }],
      }),
    ).toEqual({
      status: 'NO_RELEVANT_OPPORTUNITY',
      frameworkVersion: '2422/2026',
      planRevision: 3,
      opportunities: [],
    });
  });

  it('keeps negative-control content without an approved mapping empty', () => {
    const result = retrieveEducationPlanAiEducationOpportunities({
      subjectName: 'Tin học',
      gradeLevel: 6,
      planRevision: 3,
      distribution: [{ lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet' }],
    });

    expect(result.status).toBe('NO_RELEVANT_OPPORTUNITY');
  });

  it('hard-gates unsupported grades before mapping', () => {
    expect(
      retrieveEducationPlanAiEducationOpportunities({
        subjectName: 'Tin học',
        gradeLevel: 10,
        planRevision: 3,
        distribution: [{ lessonName: 'Bài 3. Chia sẻ thông tin an toàn' }],
      }),
    ).toEqual({
      status: 'INSUFFICIENT_BASIS',
      frameworkVersion: '2422/2026',
      planRevision: 3,
      opportunities: [],
      reason: 'SUBJECT_GRADE_UNSUPPORTED',
    });
  });
});
