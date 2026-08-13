import {
  findSubjectGroupPlanPl1RequirementKnowledgeCollisions,
  matchSubjectGroupPlanPl1RequirementKnowledge,
  tinHoc6RequirementKnowledgeCards,
} from './subject-group-plan-pl1-requirement-knowledge';

describe('Tin học 6 PL I requirement knowledge base', () => {
  it('contains exactly eight reviewed curriculum cards', () => {
    expect(tinHoc6RequirementKnowledgeCards).toHaveLength(8);

    expect(
      tinHoc6RequirementKnowledgeCards.map((card) => card.id),
    ).toEqual([
      'TH6-A1',
      'TH6-A2',
      'TH6-B1',
      'TH6-C1',
      'TH6-D1',
      'TH6-E1',
      'TH6-E2',
      'TH6-F1',
    ]);
  });

  it('keeps every card concise with structured source provenance', () => {
    for (const card of tinHoc6RequirementKnowledgeCards) {
      expect(card.subjectName).toBe('Tin học');
      expect(card.gradeLevel).toBe(6);

      expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
      expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

      expect(card.source.title).toBe(
        'Chương trình giáo dục phổ thông môn Tin học',
      );

      expect(card.source.legalBasis).toBe(
        'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
      );

      expect(card.source.sourceFile).toBe('16-CT-Tin-hoc-pdf.pdf');
      expect(card.source.pageFrom).toBeGreaterThanOrEqual(29);
      expect(card.source.pageTo).toBeLessThanOrEqual(31);
      expect(card.source.pageTo).toBeGreaterThanOrEqual(
        card.source.pageFrom,
      );

      for (const requirement of card.suggestedRequirements) {
        expect(requirement.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has no normalized match-key collision across reviewed cards', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions(),
    ).toEqual([]);
  });

  it('maps current PL I lesson 1 to TH6-C1', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 6,
      lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH6-C1');
    expect(result.card.suggestedRequirements).toHaveLength(3);
    expect(result.matchedBy).toBe('ALIAS');
  });

  it('maps current PL I lesson 2 to TH6-C1 without inventing a reliability standard', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 6,
      lessonName: 'Bài 2. Đánh giá thông tin trên Internet',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH6-C1');

    const combinedRequirements =
      result.card.suggestedRequirements.join(' ');

    expect(combinedRequirements).not.toContain('độ tin cậy');
    expect(combinedRequirements).not.toContain('chất lượng thông tin');
  });

  it('maps current PL I lesson 3 to TH6-D1', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 6,
      lessonName: 'Bài 3. Chia sẻ thông tin an toàn',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH6-D1');

    expect(
      result.card.suggestedRequirements.some((requirement) =>
        requirement.includes('chia sẻ thông tin an toàn'),
      ),
    ).toBe(true);
  });

  it('normalizes accents before stripping lesson numbering', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'TIN HOC',
      gradeLevel: 6,
      lessonName: 'Bai 12 - So do tu duy',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH6-E2');
  });

  it('matches the reviewed curriculum content name as an exact key', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 6,
      lessonName:
        'Bài 4. Biểu diễn thông tin và lưu trữ dữ liệu trong máy tính',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH6-A2');
    expect(result.matchedBy).toBe('CONTENT_NAME');
  });

  it('does not perform fuzzy or contains matching', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 6,
        lessonName:
          'Bài 99. Tìm kiếm thông tin trên Internet nâng cao',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for another grade', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 7,
        lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for another subject', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 6,
        lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for an unknown Tin học 6 lesson', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 6,
        lessonName:
          'Bài 99. Nội dung chưa có trong kho tri thức',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});