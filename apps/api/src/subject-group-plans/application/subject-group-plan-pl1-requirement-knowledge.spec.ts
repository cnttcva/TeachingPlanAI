import {
  findSubjectGroupPlanPl1RequirementKnowledgeCollisions,
  matchSubjectGroupPlanPl1RequirementKnowledge,
  validateSubjectGroupPlanPl1RequirementKnowledgeCards,
  tinHoc6RequirementKnowledgeCards,
  tinHoc7RequirementKnowledgeCards,
  type SubjectGroupPlanPl1RequirementKnowledgeCard,
} from './subject-group-plan-pl1-requirement-knowledge';
import {
  tinHoc8RequirementKnowledgeCards,
  tinHoc9RequirementKnowledgeCards,
} from './subject-group-plan-pl1-requirement-knowledge-catalog';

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
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions(
        tinHoc6RequirementKnowledgeCards,
      ),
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

  it('fails closed for a grade that is not in the knowledge base', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 10,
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

describe('Tin học 7 PL I requirement knowledge base', () => {
  it('contains exactly seven reviewed curriculum cards', () => {
    expect(tinHoc7RequirementKnowledgeCards).toHaveLength(7);

    expect(
      tinHoc7RequirementKnowledgeCards.map((card) => card.id),
    ).toEqual([
      'TH7-A1',
      'TH7-A2',
      'TH7-C1',
      'TH7-D1',
      'TH7-E1',
      'TH7-E2',
      'TH7-F1',
    ]);
  });

  it('keeps every card concise with structured source provenance', () => {
    for (const card of tinHoc7RequirementKnowledgeCards) {
      expect(card.subjectName).toBe('Tin học');
      expect(card.gradeLevel).toBe(7);

      expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
      expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

      expect(card.source.title).toBe(
        'Chương trình giáo dục phổ thông môn Tin học',
      );
      expect(card.source.legalBasis).toBe(
        'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
      );
      expect(card.source.sourceFile).toBe('16-CT-Tin-hoc-pdf.pdf');
      expect(card.source.pageFrom).toBeGreaterThanOrEqual(32);
      expect(card.source.pageTo).toBeLessThanOrEqual(34);
      expect(card.source.pageTo).toBeGreaterThanOrEqual(
        card.source.pageFrom,
      );

      for (const requirement of card.suggestedRequirements) {
        expect(requirement.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has no normalized match-key collision within Tin học 7', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions(
        tinHoc7RequirementKnowledgeCards,
      ),
    ).toEqual([]);
  });

  it.each([
    ['Bài 1. Thiết bị vào - ra', 'TH7-A1'],
    ['Bài 2. Phần mềm máy tính', 'TH7-A2'],
    ['Bài 3. Quản lý dữ liệu trong máy tính', 'TH7-A2'],
    [
      'Bài 4. Mạng xã hội và một số kênh trao đổi thông tin trên Internet',
      'TH7-C1',
    ],
    ['Bài 5. Ứng xử trên mạng', 'TH7-D1'],
    ['Bài 6. Làm quen với phần mềm bảng tính', 'TH7-E1'],
    ['Bài 7. Tính toán tự động trên bảng tính', 'TH7-E1'],
    ['Bài 8. Công cụ hỗ trợ tính toán', 'TH7-E1'],
    ['Bài 9. Trình bày bảng tính', 'TH7-E1'],
    ['Bài 10. Hoàn thiện bảng tính', 'TH7-E1'],
    ['Bài 11. Tạo bài trình chiếu', 'TH7-E2'],
    ['Bài 12. Định dạng đối tượng trên trang chiếu', 'TH7-E2'],
    [
      'Bài 13. Thực hành tổng hợp: Hoàn thiện bài trình chiếu',
      'TH7-E2',
    ],
    ['Bài 14. Thuật toán tìm kiếm tuần tự', 'TH7-F1'],
    ['Bài 15. Thuật toán tìm kiếm nhị phân', 'TH7-F1'],
    ['Bài 16. Thuật toán sắp xếp', 'TH7-F1'],
  ])('maps %s to %s', (lessonName, expectedCardId) => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 7,
      lessonName,
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe(expectedCardId);
  });

  it.each([
    'Kiểm tra đánh giá giữa kỳ I',
    'Ôn tập cuối học kì I',
    'Kiểm tra đánh giá cuối học kì I',
    'Kiểm tra đánh giá giữa học kỳ II',
    'Ôn tập cuối học kì II',
    'Kiểm tra đánh giá cuối học kì II',
  ])('fails closed for non-lesson row: %s', (lessonName) => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 7,
        lessonName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not invent a reliability standard for Tin học 7 social-network content', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 7,
      lessonName:
        'Bài 4. Mạng xã hội và một số kênh trao đổi thông tin trên Internet',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH7-C1');

    const combinedRequirements =
      result.card.suggestedRequirements.join(' ');

    expect(combinedRequirements).not.toContain('độ tin cậy');
    expect(combinedRequirements).not.toContain('chất lượng thông tin');
  });

  it('does not perform fuzzy or contains matching for Tin học 7', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 7,
        lessonName: 'Bài 17. Thuật toán sắp xếp nâng cao',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for an unknown Tin học 7 lesson', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 7,
        lessonName:
          'Bài 99. Nội dung chưa có trong kho tri thức',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Tin học 8 PL I requirement knowledge base', () => {
  it('contains exactly nine reviewed curriculum cards', () => {
    expect(tinHoc8RequirementKnowledgeCards).toHaveLength(9);

    expect(
      tinHoc8RequirementKnowledgeCards.map((card) => card.id),
    ).toEqual([
      'TH8-A1',
      'TH8-C1',
      'TH8-C2',
      'TH8-D1',
      'TH8-E1',
      'TH8-E2',
      'TH8-E3',
      'TH8-F1',
      'TH8-G1',
    ]);
  });

  it('keeps every card concise with structured source provenance', () => {
    for (const card of tinHoc8RequirementKnowledgeCards) {
      expect(card.subjectName).toBe('Tin học');
      expect(card.gradeLevel).toBe(8);

      expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
      expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

      expect(card.source.title).toBe(
        'Chương trình giáo dục phổ thông môn Tin học',
      );
      expect(card.source.legalBasis).toBe(
        'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
      );
      expect(card.source.sourceFile).toBe('16-CT-Tin-hoc-pdf.pdf');
      expect(card.source.pageFrom).toBeGreaterThanOrEqual(34);
      expect(card.source.pageTo).toBeLessThanOrEqual(36);
      expect(card.source.pageTo).toBeGreaterThanOrEqual(
        card.source.pageFrom,
      );

      for (const requirement of card.suggestedRequirements) {
        expect(requirement.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has no normalized match-key collision within Tin học 8', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions(
        tinHoc8RequirementKnowledgeCards,
      ),
    ).toEqual([]);
  });

  it.each([
    ['Bài 1. Lược sử công cụ tính toán', 'TH8-A1', 'ALIAS'],
    ['Bài 2. Thông tin trong môi trường số', 'TH8-C1', 'ALIAS'],
    ['Bài 3. Thực hành khai thác thông tin số', 'TH8-C2', 'ALIAS'],
    [
      'Bài 4. Đạo đức và văn hóa trong sử dụng công nghệ số',
      'TH8-D1',
      'ALIAS',
    ],
    [
      'Bài 5. Sử dụng bảng tính giải quyết bài toán thực tế',
      'TH8-E1',
      'ALIAS',
    ],
    ['Bài 6. Sắp xếp và lọc dữ liệu', 'TH8-E1', 'ALIAS'],
    ['Bài 7. Trình bày dữ liệu bằng biểu đồ', 'TH8-E1', 'ALIAS'],
    [
      'Bài 8. Soạn thảo văn bản và phần mềm trình chiếu nâng cao',
      'TH8-E2',
      'CONTENT_NAME',
    ],
    [
      'Bài 9. Làm quen với phần mềm chỉnh sửa ảnh',
      'TH8-E3',
      'CONTENT_NAME',
    ],
    ['Bài 10. Gỡ lỗi', 'TH8-F1', 'ALIAS'],
    ['Bài 11. Tin học với nghề nghiệp', 'TH8-G1', 'ALIAS'],
  ])(
    'maps reviewed Tin học 8 key %s to %s',
    (lessonName, expectedCardId, expectedMatchedBy) => {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 8,
        lessonName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error('Expected MATCHED result.');
      }

      expect(result.card.id).toBe(expectedCardId);
      expect(result.matchedBy).toBe(expectedMatchedBy);
    },
  );

  it('keeps the official Tin học 8 information-reliability requirement', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 8,
      lessonName: 'Bài 2. Thông tin trong môi trường số',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH8-C1');
    expect(
      result.card.suggestedRequirements.join(' '),
    ).toContain('độ tin cậy');
  });

  it('does not perform fuzzy or contains matching for Tin học 8', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 8,
        lessonName: 'Bài 99. Gỡ lỗi nâng cao',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for an unknown Tin học 8 lesson', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 8,
        lessonName: 'Bài 99. Nội dung chưa có trong kho tri thức',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Tin học 9 PL I requirement knowledge base', () => {
  it('contains exactly nine reviewed curriculum cards', () => {
    expect(tinHoc9RequirementKnowledgeCards).toHaveLength(9);

    expect(
      tinHoc9RequirementKnowledgeCards.map((card) => card.id),
    ).toEqual([
      'TH9-A1',
      'TH9-C1',
      'TH9-D1',
      'TH9-E1',
      'TH9-E2',
      'TH9-E3',
      'TH9-E4',
      'TH9-F1',
      'TH9-G1',
    ]);
  });

  it('keeps every card concise with structured source provenance', () => {
    for (const card of tinHoc9RequirementKnowledgeCards) {
      expect(card.subjectName).toBe('Tin học');
      expect(card.gradeLevel).toBe(9);

      expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
      expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

      expect(card.source.title).toBe(
        'Chương trình giáo dục phổ thông môn Tin học',
      );
      expect(card.source.legalBasis).toBe(
        'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
      );
      expect(card.source.sourceFile).toBe('16-CT-Tin-hoc-pdf.pdf');
      expect(card.source.pageFrom).toBeGreaterThanOrEqual(37);
      expect(card.source.pageTo).toBeLessThanOrEqual(39);
      expect(card.source.pageTo).toBeGreaterThanOrEqual(
        card.source.pageFrom,
      );

      for (const requirement of card.suggestedRequirements) {
        expect(requirement.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('has no normalized match-key collision within Tin học 9', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions(
        tinHoc9RequirementKnowledgeCards,
      ),
    ).toEqual([]);
  });

  it.each([
    ['Bài 1. Thế giới kỹ thuật số', 'TH9-A1', 'ALIAS'],
    ['Bài 2. Thông tin trong giải quyết vấn đề', 'TH9-C1', 'ALIAS'],
    [
      'Bài 3. Thực hành: Đánh giá chất lượng thông tin',
      'TH9-C1',
      'ALIAS',
    ],
    [
      'Bài 4. Một số vấn đề pháp lý về sử dụng dịch vụ Internet',
      'TH9-D1',
      'ALIAS',
    ],
    ['Bài 5. Tìm hiểu phần mềm mô phỏng', 'TH9-E1', 'ALIAS'],
    [
      'Bài 6. Thực hành: Khai thác phần mềm mô phỏng',
      'TH9-E1',
      'ALIAS',
    ],
    [
      'Bài 7. Trình bày thông tin trong trao đổi và hợp tác',
      'TH9-E2',
      'CONTENT_NAME',
    ],
    ['Bài 8. Sử dụng công cụ xác thực dữ liệu', 'TH9-E3', 'ALIAS'],
    ['Bài 9. Sử dụng hàm Countif', 'TH9-E3', 'ALIAS'],
    ['Bài 10. Sử dụng hàm Sumif', 'TH9-E3', 'ALIAS'],
    ['Bài 11. Sử dụng hàm If', 'TH9-E3', 'ALIAS'],
    [
      'Bài 12. Hoàn thiện bảng tính quản lí tài chính gia đình',
      'TH9-E3',
      'ALIAS',
    ],
    ['Bài 13. Làm quen với phần mềm làm video', 'TH9-E4', 'CONTENT_NAME'],
    ['Bài 14. Giải quyết vấn đề', 'TH9-F1', 'ALIAS'],
    ['Bài 15. Bài toán tin học', 'TH9-F1', 'ALIAS'],
    [
      'Bài 16. Thực hành: Lập chương trình máy tính',
      'TH9-F1',
      'ALIAS',
    ],
    ['Bài 17. Tin học và thế giới nghề nghiệp', 'TH9-G1', 'ALIAS'],
  ])(
    'maps reviewed Tin học 9 key %s to %s',
    (lessonName, expectedCardId, expectedMatchedBy) => {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 9,
        lessonName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error('Expected MATCHED result.');
      }

      expect(result.card.id).toBe(expectedCardId);
      expect(result.matchedBy).toBe(expectedMatchedBy);
    },
  );

  it('keeps the official Tin học 9 information-quality criteria', () => {
    const result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Tin học',
      gradeLevel: 9,
      lessonName: 'Bài 3. Thực hành: Đánh giá chất lượng thông tin',
    });

    expect(result.status).toBe('MATCHED');

    if (result.status !== 'MATCHED') {
      throw new Error('Expected MATCHED result.');
    }

    expect(result.card.id).toBe('TH9-C1');

    const combinedRequirements =
      result.card.suggestedRequirements.join(' ');

    expect(combinedRequirements).toContain('tính mới');
    expect(combinedRequirements).toContain('tính chính xác');
    expect(combinedRequirements).toContain('tính đầy đủ');
    expect(combinedRequirements).toContain('tính sử dụng được');
  });

  it('keeps grade hard-gating for a Tin học 9-only alias', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 8,
        lessonName: 'Bài 2. Thông tin trong giải quyết vấn đề',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Tin học 9', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 9,
        lessonName: 'Bài 99. Sử dụng hàm If nâng cao',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for an unknown Tin học 9 lesson', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 9,
        lessonName: 'Bài 99. Nội dung chưa có trong kho tri thức',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('PL I requirement knowledge collision scope', () => {
  const createCard = (
    id: string,
    gradeLevel: number,
    aliases: readonly string[],
  ): SubjectGroupPlanPl1RequirementKnowledgeCard => ({
    id,
    subjectName: 'Tin học',
    gradeLevel,
    topicCode: 'X',
    topicName: 'Kiểm thử',
    contentName: `Nội dung ${id}`,
    aliases,
    suggestedRequirements: ['Yêu cầu kiểm thử.'],
    source: {
      title: 'Nguồn kiểm thử',
      legalBasis: 'Căn cứ kiểm thử',
      sourceFile: 'test.pdf',
      pageFrom: 1,
      pageTo: 1,
    },
  });

  it('allows the same normalized alias in different grades', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions([
        createCard('GRADE6', 6, ['cùng alias']),
        createCard('GRADE7', 7, ['cùng alias']),
      ]),
    ).toEqual([]);
  });

  it('detects the same normalized alias owned by different cards in one grade', () => {
    expect(
      findSubjectGroupPlanPl1RequirementKnowledgeCollisions([
        createCard('CARD-A', 7, ['trùng alias']),
        createCard('CARD-B', 7, ['trùng alias']),
      ]),
    ).toEqual([
      {
        normalizedKey: 'trung alias',
        cardIds: ['CARD-A', 'CARD-B'],
      },
    ]);
  });
});

describe('PL I requirement knowledge factory validation', () => {
  it('validates the complete registered catalog', () => {
    expect(() =>
      validateSubjectGroupPlanPl1RequirementKnowledgeCards(),
    ).not.toThrow();
  });

  it('fails closed for invalid future data-pack content', () => {
    const invalidCard: SubjectGroupPlanPl1RequirementKnowledgeCard = {
      id: 'INVALID',
      subjectName: 'Tin học',
      gradeLevel: 8,
      topicCode: 'X',
      topicName: 'Kiểm thử',
      contentName: 'Nội dung kiểm thử',
      aliases: [''],
      suggestedRequirements: ['Yêu cầu kiểm thử.'],
      source: {
        title: 'Nguồn kiểm thử',
        legalBasis: 'Căn cứ kiểm thử',
        sourceFile: 'test.pdf',
        pageFrom: 1,
        pageTo: 1,
      },
    };

    expect(() =>
      validateSubjectGroupPlanPl1RequirementKnowledgeCards([invalidCard]),
    ).toThrow('alias must not be empty');
  });
});
