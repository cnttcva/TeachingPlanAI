import {
  findSubjectGroupPlanPl1RequirementKnowledgeCollisions,
  matchSubjectGroupPlanPl1RequirementKnowledge,
  validateSubjectGroupPlanPl1RequirementKnowledgeCards,
  tinHoc6RequirementKnowledgeCards,
  tinHoc7RequirementKnowledgeCards,
  type SubjectGroupPlanPl1RequirementKnowledgeCard,
} from './subject-group-plan-pl1-requirement-knowledge';
import { subjectGroupPlanPl1RequirementKnowledgeCards } from './subject-group-plan-pl1-requirement-knowledge-catalog';
import {
  tinHoc8RequirementKnowledgeCards,
  tinHoc9RequirementKnowledgeCards,
  nguVan6RequirementKnowledgeCards,
  nguVan7RequirementKnowledgeCards,
  nguVan8RequirementKnowledgeCards,
  nguVan9RequirementKnowledgeCards,
  tiengAnh6RequirementKnowledgeCards,
  tiengAnh7RequirementKnowledgeCards,
  tiengAnh8RequirementKnowledgeCards,
  tiengAnh9RequirementKnowledgeCards,
  khoaHocTuNhien6RequirementKnowledgeCards,
  khoaHocTuNhien7RequirementKnowledgeCards,
  khoaHocTuNhien8RequirementKnowledgeCards,
  khoaHocTuNhien9RequirementKnowledgeCards,
  giaoDucCongDan6RequirementKnowledgeCards,
  giaoDucCongDan7RequirementKnowledgeCards,
  giaoDucCongDan8RequirementKnowledgeCards,
  giaoDucCongDan9RequirementKnowledgeCards,
  lichSuVaDiaLi6RequirementKnowledgeCards,
  lichSuVaDiaLi7RequirementKnowledgeCards,
  lichSuVaDiaLi8RequirementKnowledgeCards,
  lichSuVaDiaLi9RequirementKnowledgeCards,
  congNghe6RequirementKnowledgeCards,
  congNghe7RequirementKnowledgeCards,
  congNghe8RequirementKnowledgeCards,
  congNghe9RequirementKnowledgeCards,
  giaoDucTheChat6RequirementKnowledgeCards,
  giaoDucTheChat7RequirementKnowledgeCards,
  giaoDucTheChat8RequirementKnowledgeCards,
  giaoDucTheChat9RequirementKnowledgeCards,
  ngheThuat6RequirementKnowledgeCards,
  ngheThuat7RequirementKnowledgeCards,
  ngheThuat8RequirementKnowledgeCards,
  ngheThuat9RequirementKnowledgeCards,
  giaoDucDiaPhuong6RequirementKnowledgeCards,
  giaoDucDiaPhuong7RequirementKnowledgeCards,
  giaoDucDiaPhuong8RequirementKnowledgeCards,
  giaoDucDiaPhuong9RequirementKnowledgeCards,
  hoatDongTraiNghiemHuongNghiep6RequirementKnowledgeCards,
  hoatDongTraiNghiemHuongNghiep7RequirementKnowledgeCards,
  hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards,
  hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards,
  toan6RequirementKnowledgeCards,
  toan7RequirementKnowledgeCards,
  toan8RequirementKnowledgeCards,
  toan9RequirementKnowledgeCards,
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


describe('Toán 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: toan6RequirementKnowledgeCards,
      pageFrom: 47,
      pageTo: 54,
    },
    {
      gradeLevel: 7,
      cards: toan7RequirementKnowledgeCards,
      pageFrom: 56,
      pageTo: 62,
    },
    {
      gradeLevel: 8,
      cards: toan8RequirementKnowledgeCards,
      pageFrom: 63,
      pageTo: 70,
    },
    {
      gradeLevel: 9,
      cards: toan9RequirementKnowledgeCards,
      pageFrom: 71,
      pageTo: 78,
    },
  ] as const;

  const allToanCards = [
    ...toan6RequirementKnowledgeCards,
    ...toan7RequirementKnowledgeCards,
    ...toan8RequirementKnowledgeCards,
    ...toan9RequirementKnowledgeCards,
  ];

  it('contains exactly the 76 locked curriculum cards by grade', () => {
    expect(toan6RequirementKnowledgeCards).toHaveLength(21);
    expect(toan7RequirementKnowledgeCards).toHaveLength(20);
    expect(toan8RequirementKnowledgeCards).toHaveLength(17);
    expect(toan9RequirementKnowledgeCards).toHaveLength(18);

    expect(toan6RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'TO6-NA01',
      'TO6-NA02',
      'TO6-NA03',
      'TO6-NA04',
      'TO6-NA05',
      'TO6-NA06',
      'TO6-NA07',
      'TO6-NA08',
      'TO6-GM01',
      'TO6-GM02',
      'TO6-GM03',
      'TO6-GM04',
      'TO6-GM05',
      'TO6-GM06',
      'TO6-GM07',
      'TO6-GM08',
      'TO6-SP01',
      'TO6-SP02',
      'TO6-SP03',
      'TO6-SP04',
      'TO6-SP05',
    ],
    );
    expect(toan7RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'TO7-NA01',
      'TO7-NA02',
      'TO7-NA03',
      'TO7-NA04',
      'TO7-NA05',
      'TO7-NA06',
      'TO7-NA07',
      'TO7-GM01',
      'TO7-GM02',
      'TO7-GM03',
      'TO7-GM04',
      'TO7-GM05',
      'TO7-GM06',
      'TO7-GM07',
      'TO7-GM08',
      'TO7-GM09',
      'TO7-SP01',
      'TO7-SP02',
      'TO7-SP03',
      'TO7-SP04',
    ],
    );
    expect(toan8RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'TO8-NA01',
      'TO8-NA02',
      'TO8-NA03',
      'TO8-NA04',
      'TO8-NA05',
      'TO8-NA06',
      'TO8-GM01',
      'TO8-GM02',
      'TO8-GM03',
      'TO8-GM04',
      'TO8-GM05',
      'TO8-GM06',
      'TO8-GM07',
      'TO8-SP01',
      'TO8-SP02',
      'TO8-SP03',
      'TO8-SP04',
    ],
    );
    expect(toan9RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'TO9-NA01',
      'TO9-NA02',
      'TO9-NA03',
      'TO9-NA04',
      'TO9-NA05',
      'TO9-NA06',
      'TO9-NA07',
      'TO9-GM01',
      'TO9-GM02',
      'TO9-GM03',
      'TO9-GM04',
      'TO9-GM05',
      'TO9-GM06',
      'TO9-GM07',
      'TO9-GM08',
      'TO9-SP01',
      'TO9-SP02',
      'TO9-SP03',
    ],
    );
  });

  it('keeps every Toán card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Toán');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['NA', 'GM', 'SP']).toContain(card.topicCode);
        expect([
          'Số và Đại số',
          'Hình học và Đo lường',
          'Thống kê và Xác suất',
        ]).toContain(card.topicName);

        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Toán',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe('3. CT_Toan.pdf');
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 28/32/16 distribution across the three Toán strands', () => {
    const strandCounts = {
      'Số và Đại số': 0,
      'Hình học và Đo lường': 0,
      'Thống kê và Xác suất': 0,
    };

    for (const card of allToanCards) {
      if (card.topicName === 'Số và Đại số') {
        strandCounts['Số và Đại số'] += 1;
      } else if (card.topicName === 'Hình học và Đo lường') {
        strandCounts['Hình học và Đo lường'] += 1;
      } else if (card.topicName === 'Thống kê và Xác suất') {
        strandCounts['Thống kê và Xác suất'] += 1;
      }
    }

    expect(strandCounts).toEqual({
      'Số và Đại số': 28,
      'Hình học và Đo lường': 32,
      'Thống kê và Xác suất': 16,
    });
  });

  it('has no normalized match-key collision within any Toán grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Toán content name as an exact content key', () => {
    for (const card of allToanCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Toán canonical content', () => {
    const grade9Card = toan9RequirementKnowledgeCards.find(
      (card) => card.id === 'TO9-NA01',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected TO9-NA01.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: 6,
        lessonName: 'Bài 1. Số tự nhiên',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Toán', () => {
    const card = toan8RequirementKnowledgeCards.find(
      (item) => item.id === 'TO8-GM02',
    );

    if (card === undefined) {
      throw new Error('Expected TO8-GM02.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Toán content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Toán',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});


describe('Ngữ văn 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: nguVan6RequirementKnowledgeCards,
      pageFrom: 40,
      pageTo: 44,
    },
    {
      gradeLevel: 7,
      cards: nguVan7RequirementKnowledgeCards,
      pageFrom: 45,
      pageTo: 49,
    },
    {
      gradeLevel: 8,
      cards: nguVan8RequirementKnowledgeCards,
      pageFrom: 49,
      pageTo: 54,
    },
    {
      gradeLevel: 9,
      cards: nguVan9RequirementKnowledgeCards,
      pageFrom: 54,
      pageTo: 59,
    },
  ] as const;

  const allNguVanCards = [
    ...nguVan6RequirementKnowledgeCards,
    ...nguVan7RequirementKnowledgeCards,
    ...nguVan8RequirementKnowledgeCards,
    ...nguVan9RequirementKnowledgeCards,
  ];

  it('contains exactly the 57 locked curriculum cards by grade', () => {
    expect(nguVan6RequirementKnowledgeCards).toHaveLength(13);
    expect(nguVan7RequirementKnowledgeCards).toHaveLength(14);
    expect(nguVan8RequirementKnowledgeCards).toHaveLength(14);
    expect(nguVan9RequirementKnowledgeCards).toHaveLength(16);

    expect(nguVan6RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'NV6-R01',
      'NV6-R02',
      'NV6-R03',
      'NV6-R04',
      'NV6-R05',
      'NV6-W01',
      'NV6-W02',
      'NV6-W03',
      'NV6-W04',
      'NV6-W05',
      'NV6-SL01',
      'NV6-SL02',
      'NV6-SL03',
    ],
    );
    expect(nguVan7RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'NV7-R01',
      'NV7-R02',
      'NV7-R03',
      'NV7-R04',
      'NV7-R05',
      'NV7-R06',
      'NV7-W01',
      'NV7-W02',
      'NV7-W03',
      'NV7-W04',
      'NV7-W05',
      'NV7-SL01',
      'NV7-SL02',
      'NV7-SL03',
    ],
    );
    expect(nguVan8RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'NV8-R01',
      'NV8-R02',
      'NV8-R03',
      'NV8-R04',
      'NV8-R05',
      'NV8-W01',
      'NV8-W02',
      'NV8-W03',
      'NV8-W04',
      'NV8-W05',
      'NV8-W06',
      'NV8-SL01',
      'NV8-SL02',
      'NV8-SL03',
    ],
    );
    expect(nguVan9RequirementKnowledgeCards.map((card) => card.id)).toEqual(
    [
      'NV9-R01',
      'NV9-R02',
      'NV9-R03',
      'NV9-R04',
      'NV9-R05',
      'NV9-R06',
      'NV9-W01',
      'NV9-W02',
      'NV9-W03',
      'NV9-W04',
      'NV9-W05',
      'NV9-W06',
      'NV9-SL01',
      'NV9-SL02',
      'NV9-SL03',
      'NV9-SL04',
    ],
    );
  });

  it('keeps every Ngữ văn card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Ngữ văn');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['R', 'W', 'SL']).toContain(card.topicCode);
        expect(['Đọc', 'Viết', 'Nói và nghe']).toContain(card.topicName);

        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);

        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Ngữ văn',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe('2. CT_Ngu van.pdf');
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 22/22/13 distribution across the three Ngữ văn strands', () => {
    const strandCounts = {
      Đọc: 0,
      Viết: 0,
      'Nói và nghe': 0,
    };

    for (const card of allNguVanCards) {
      if (card.topicName === 'Đọc') {
        strandCounts.Đọc += 1;
      } else if (card.topicName === 'Viết') {
        strandCounts.Viết += 1;
      } else if (card.topicName === 'Nói và nghe') {
        strandCounts['Nói và nghe'] += 1;
      }
    }

    expect(strandCounts).toEqual({
      Đọc: 22,
      Viết: 22,
      'Nói và nghe': 13,
    });
  });

  it('has no normalized match-key collision within any Ngữ văn grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Ngữ văn content name as an exact content key', () => {
    for (const card of allNguVanCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Ngữ văn canonical content', () => {
    const grade9Card = nguVan9RequirementKnowledgeCards.find(
      (card) => card.id === 'NV9-R01',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected NV9-R01.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Toán',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 6,
        lessonName: 'Bài 1. Thánh Gióng',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Ngữ văn', () => {
    const card = nguVan8RequirementKnowledgeCards.find(
      (item) => item.id === 'NV8-R03',
    );

    if (card === undefined) {
      throw new Error('Expected NV8-R03.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Ngữ văn content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Ngữ văn',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Tiếng Anh 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: tiengAnh6RequirementKnowledgeCards,
      pageFrom: 32,
      pageTo: 34,
    },
    {
      gradeLevel: 7,
      cards: tiengAnh7RequirementKnowledgeCards,
      pageFrom: 35,
      pageTo: 36,
    },
    {
      gradeLevel: 8,
      cards: tiengAnh8RequirementKnowledgeCards,
      pageFrom: 37,
      pageTo: 38,
    },
    {
      gradeLevel: 9,
      cards: tiengAnh9RequirementKnowledgeCards,
      pageFrom: 39,
      pageTo: 40,
    },
  ] as const;

  const allTiengAnhCards = [
    ...tiengAnh6RequirementKnowledgeCards,
    ...tiengAnh7RequirementKnowledgeCards,
    ...tiengAnh8RequirementKnowledgeCards,
    ...tiengAnh9RequirementKnowledgeCards,
  ];

  it('contains exactly the 16 locked curriculum cards by grade', () => {
    expect(tiengAnh6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'TA6-L01',
      'TA6-S01',
      'TA6-R01',
      'TA6-W01',
    ]);
    expect(tiengAnh7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'TA7-L01',
      'TA7-S01',
      'TA7-R01',
      'TA7-W01',
    ]);
    expect(tiengAnh8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'TA8-L01',
      'TA8-S01',
      'TA8-R01',
      'TA8-W01',
    ]);
    expect(tiengAnh9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'TA9-L01',
      'TA9-S01',
      'TA9-R01',
      'TA9-W01',
    ]);
  });

  it('keeps every Tiếng Anh card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Tiếng Anh');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['L', 'S', 'R', 'W']).toContain(card.topicCode);
        expect(['Nghe', 'Nói', 'Đọc', 'Viết']).toContain(card.topicName);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Tiếng Anh',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe(
          '22-CT-Tieng-Anh-3-12-pdf.pdf',
        );
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 4/4/4/4 distribution across the four communication skills', () => {
    const skillCounts = {
      Nghe: 0,
      Nói: 0,
      Đọc: 0,
      Viết: 0,
    };

    for (const card of allTiengAnhCards) {
      if (card.topicName === 'Nghe') {
        skillCounts.Nghe += 1;
      } else if (card.topicName === 'Nói') {
        skillCounts.Nói += 1;
      } else if (card.topicName === 'Đọc') {
        skillCounts.Đọc += 1;
      } else if (card.topicName === 'Viết') {
        skillCounts.Viết += 1;
      }
    }

    expect(skillCounts).toEqual({
      Nghe: 4,
      Nói: 4,
      Đọc: 4,
      Viết: 4,
    });
  });

  it('has no normalized match-key collision within any Tiếng Anh grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Tiếng Anh content name as an exact content key', () => {
    for (const card of allTiengAnhCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tiếng Anh',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Tiếng Anh canonical content', () => {
    const grade9Card = tiengAnh9RequirementKnowledgeCards.find(
      (card) => card.id === 'TA9-R01',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected TA9-R01.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Ngữ văn',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tiếng Anh',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK Unit/Lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tiếng Anh',
        gradeLevel: 6,
        lessonName: 'Unit 1. My new school',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Tiếng Anh', () => {
    const card = tiengAnh8RequirementKnowledgeCards.find(
      (item) => item.id === 'TA8-R01',
    );

    if (card === undefined) {
      throw new Error('Expected TA8-R01.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tiếng Anh',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Tiếng Anh content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tiếng Anh',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Tiếng Anh',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Khoa học tự nhiên 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: khoaHocTuNhien6RequirementKnowledgeCards,
      pageFrom: 22,
      pageTo: 33,
    },
    {
      gradeLevel: 7,
      cards: khoaHocTuNhien7RequirementKnowledgeCards,
      pageFrom: 33,
      pageTo: 42,
    },
    {
      gradeLevel: 8,
      cards: khoaHocTuNhien8RequirementKnowledgeCards,
      pageFrom: 43,
      pageTo: 58,
    },
    {
      gradeLevel: 9,
      cards: khoaHocTuNhien9RequirementKnowledgeCards,
      pageFrom: 59,
      pageTo: 75,
    },
  ] as const;

  const allKhoaHocTuNhienCards = [
    ...khoaHocTuNhien6RequirementKnowledgeCards,
    ...khoaHocTuNhien7RequirementKnowledgeCards,
    ...khoaHocTuNhien8RequirementKnowledgeCards,
    ...khoaHocTuNhien9RequirementKnowledgeCards,
  ];

  it('contains exactly the 85 locked curriculum cards by grade', () => {
    expect(khoaHocTuNhien6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'KHTN6-M01',
      'KHTN6-C01',
      'KHTN6-C02',
      'KHTN6-C03',
      'KHTN6-C04',
      'KHTN6-C05',
      'KHTN6-V01',
      'KHTN6-V02',
      'KHTN6-V03',
      'KHTN6-V04',
      'KHTN6-V05',
      'KHTN6-V06',
      'KHTN6-V07',
      'KHTN6-E01',
      'KHTN6-E02',
      'KHTN6-E03',
      'KHTN6-T01',
      'KHTN6-T02',
    ]);
    expect(khoaHocTuNhien7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'KHTN7-M01',
      'KHTN7-C01',
      'KHTN7-C02',
      'KHTN7-C03',
      'KHTN7-C04',
      'KHTN7-C05',
      'KHTN7-V01',
      'KHTN7-V02',
      'KHTN7-V03',
      'KHTN7-V04',
      'KHTN7-V05',
      'KHTN7-V06',
      'KHTN7-V07',
      'KHTN7-E01',
      'KHTN7-E02',
      'KHTN7-E03',
      'KHTN7-E04',
    ]);
    expect(khoaHocTuNhien8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'KHTN8-M01',
      'KHTN8-C01',
      'KHTN8-C02',
      'KHTN8-C03',
      'KHTN8-C04',
      'KHTN8-C05',
      'KHTN8-C06',
      'KHTN8-C07',
      'KHTN8-C08',
      'KHTN8-V01',
      'KHTN8-V02',
      'KHTN8-V03',
      'KHTN8-V04',
      'KHTN8-V05',
      'KHTN8-V06',
      'KHTN8-V07',
      'KHTN8-V08',
      'KHTN8-E01',
      'KHTN8-E02',
      'KHTN8-E03',
      'KHTN8-E04',
      'KHTN8-T01',
    ]);
    expect(khoaHocTuNhien9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'KHTN9-M01',
      'KHTN9-C01',
      'KHTN9-C02',
      'KHTN9-C03',
      'KHTN9-C04',
      'KHTN9-C05',
      'KHTN9-C06',
      'KHTN9-C07',
      'KHTN9-V01',
      'KHTN9-V02',
      'KHTN9-V03',
      'KHTN9-V04',
      'KHTN9-V05',
      'KHTN9-V06',
      'KHTN9-V07',
      'KHTN9-V08',
      'KHTN9-V09',
      'KHTN9-V10',
      'KHTN9-V11',
      'KHTN9-V12',
      'KHTN9-E01',
      'KHTN9-E02',
      'KHTN9-E03',
      'KHTN9-E04',
      'KHTN9-E05',
      'KHTN9-E06',
      'KHTN9-T01',
      'KHTN9-T02',
    ]);
  });

  it('keeps every Khoa học tự nhiên card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Khoa học tự nhiên');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['M', 'C', 'V', 'E', 'T']).toContain(card.topicCode);
        expect([
          'Mở đầu',
          'Chất và sự biến đổi của chất',
          'Vật sống',
          'Năng lượng và sự biến đổi',
          'Trái Đất và bầu trời',
        ]).toContain(card.topicName);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Khoa học tự nhiên',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe(
          '11. CT_Khoa hoc tu nhien (1).pdf',
        );
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked distribution across the five Khoa học tự nhiên strands', () => {
    const counts = {
      M: 0,
      C: 0,
      V: 0,
      E: 0,
      T: 0,
    };

    for (const card of allKhoaHocTuNhienCards) {
      if (
        card.topicCode === 'M' ||
        card.topicCode === 'C' ||
        card.topicCode === 'V' ||
        card.topicCode === 'E' ||
        card.topicCode === 'T'
      ) {
        counts[card.topicCode] += 1;
      }
    }

    expect(counts).toEqual({
      M: 4,
      C: 25,
      V: 34,
      E: 17,
      T: 5,
    });
  });

  it('has no normalized match-key collision within any Khoa học tự nhiên grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Khoa học tự nhiên content name as an exact content key', () => {
    for (const card of allKhoaHocTuNhienCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Khoa học tự nhiên',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Khoa học tự nhiên canonical content', () => {
    const grade9Card = khoaHocTuNhien9RequirementKnowledgeCards.find(
      (card) => card.id === 'KHTN9-V06',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected KHTN9-V06.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Sinh học',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Khoa học tự nhiên',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Khoa học tự nhiên',
        gradeLevel: 6,
        lessonName: 'Bài 1. Thế giới tự nhiên quanh em',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Khoa học tự nhiên', () => {
    const card = khoaHocTuNhien8RequirementKnowledgeCards.find(
      (item) => item.id === 'KHTN8-C07',
    );

    if (card === undefined) {
      throw new Error('Expected KHTN8-C07.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Khoa học tự nhiên',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Khoa học tự nhiên content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Khoa học tự nhiên',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Khoa học tự nhiên',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Giáo dục công dân 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: giaoDucCongDan6RequirementKnowledgeCards,
      pageFrom: 28,
      pageTo: 30,
    },
    {
      gradeLevel: 7,
      cards: giaoDucCongDan7RequirementKnowledgeCards,
      pageFrom: 31,
      pageTo: 33,
    },
    {
      gradeLevel: 8,
      cards: giaoDucCongDan8RequirementKnowledgeCards,
      pageFrom: 34,
      pageTo: 37,
    },
    {
      gradeLevel: 9,
      cards: giaoDucCongDan9RequirementKnowledgeCards,
      pageFrom: 37,
      pageTo: 39,
    },
  ] as const;

  const allGiaoDucCongDanCards = [
    ...giaoDucCongDan6RequirementKnowledgeCards,
    ...giaoDucCongDan7RequirementKnowledgeCards,
    ...giaoDucCongDan8RequirementKnowledgeCards,
    ...giaoDucCongDan9RequirementKnowledgeCards,
  ];

  it('contains exactly the 40 locked curriculum cards by grade', () => {
    expect(giaoDucCongDan6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDCD6-DD01',
      'GDCD6-DD02',
      'GDCD6-DD03',
      'GDCD6-DD04',
      'GDCD6-DD05',
      'GDCD6-KS01',
      'GDCD6-KS02',
      'GDCD6-KT01',
      'GDCD6-PL01',
      'GDCD6-PL02',
    ]);
    expect(giaoDucCongDan7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDCD7-DD01',
      'GDCD7-DD02',
      'GDCD7-DD03',
      'GDCD7-DD04',
      'GDCD7-DD05',
      'GDCD7-KS01',
      'GDCD7-KS02',
      'GDCD7-KT01',
      'GDCD7-PL01',
      'GDCD7-PL02',
    ]);
    expect(giaoDucCongDan8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDCD8-DD01',
      'GDCD8-DD02',
      'GDCD8-DD03',
      'GDCD8-DD04',
      'GDCD8-DD05',
      'GDCD8-KS01',
      'GDCD8-KS02',
      'GDCD8-KT01',
      'GDCD8-PL01',
      'GDCD8-PL02',
    ]);
    expect(giaoDucCongDan9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDCD9-DD01',
      'GDCD9-DD02',
      'GDCD9-DD03',
      'GDCD9-DD04',
      'GDCD9-DD05',
      'GDCD9-KS01',
      'GDCD9-KS02',
      'GDCD9-KT01',
      'GDCD9-PL01',
      'GDCD9-PL02',
    ]);
  });

  it('keeps every Giáo dục công dân card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Giáo dục công dân');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['DD', 'KS', 'KT', 'PL']).toContain(card.topicCode);
        expect([
          'Giáo dục đạo đức',
          'Giáo dục kĩ năng sống',
          'Giáo dục kinh tế',
          'Giáo dục pháp luật',
        ]).toContain(card.topicName);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Giáo dục công dân',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe(
          '4. CT_Giao duc cong dan (1).pdf',
        );
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 20/8/4/8 distribution across the four Giáo dục công dân strands', () => {
    const counts = {
      DD: 0,
      KS: 0,
      KT: 0,
      PL: 0,
    };

    for (const card of allGiaoDucCongDanCards) {
      if (
        card.topicCode === 'DD' ||
        card.topicCode === 'KS' ||
        card.topicCode === 'KT' ||
        card.topicCode === 'PL'
      ) {
        counts[card.topicCode] += 1;
      }
    }

    expect(counts).toEqual({
      DD: 20,
      KS: 8,
      KT: 4,
      PL: 8,
    });
  });

  it('has no normalized match-key collision within any Giáo dục công dân grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Giáo dục công dân content name as an exact content key', () => {
    for (const card of allGiaoDucCongDanCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục công dân',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Giáo dục công dân canonical content', () => {
    const grade9Card = giaoDucCongDan9RequirementKnowledgeCards.find(
      (card) => card.id === 'GDCD9-PL01',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected GDCD9-PL01.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục kinh tế và pháp luật',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục công dân',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục công dân',
        gradeLevel: 6,
        lessonName: 'Bài 1. Em tự hào về gia đình mình',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Giáo dục công dân', () => {
    const card = giaoDucCongDan8RequirementKnowledgeCards.find(
      (item) => item.id === 'GDCD8-DD05',
    );

    if (card === undefined) {
      throw new Error('Expected GDCD8-DD05.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục công dân',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Giáo dục công dân content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục công dân',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Giáo dục công dân',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Lịch sử và Địa lí 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: lichSuVaDiaLi6RequirementKnowledgeCards,
      pageFrom: 10,
      pageTo: 20,
    },
    {
      gradeLevel: 7,
      cards: lichSuVaDiaLi7RequirementKnowledgeCards,
      pageFrom: 20,
      pageTo: 30,
    },
    {
      gradeLevel: 8,
      cards: lichSuVaDiaLi8RequirementKnowledgeCards,
      pageFrom: 30,
      pageTo: 39,
    },
    {
      gradeLevel: 9,
      cards: lichSuVaDiaLi9RequirementKnowledgeCards,
      pageFrom: 39,
      pageTo: 51,
    },
  ] as const;

  const allLichSuVaDiaLiCards = [
    ...lichSuVaDiaLi6RequirementKnowledgeCards,
    ...lichSuVaDiaLi7RequirementKnowledgeCards,
    ...lichSuVaDiaLi8RequirementKnowledgeCards,
    ...lichSuVaDiaLi9RequirementKnowledgeCards,
  ];

  it('contains exactly the 70 locked curriculum cards by grade', () => {
    expect(lichSuVaDiaLi6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'LSDL6-DL01',
      'LSDL6-DL02',
      'LSDL6-DL03',
      'LSDL6-DL04',
      'LSDL6-DL05',
      'LSDL6-DL06',
      'LSDL6-DL07',
      'LSDL6-DL08',
      'LSDL6-LS01',
      'LSDL6-LS02',
      'LSDL6-LS03',
      'LSDL6-LS04',
      'LSDL6-LS05',
      'LSDL6-LS06',
      'LSDL6-LS07',
      'LSDL6-LS08',
      'LSDL6-LS09',
    ]);
    expect(lichSuVaDiaLi7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'LSDL7-DL01',
      'LSDL7-DL02',
      'LSDL7-DL03',
      'LSDL7-DL04',
      'LSDL7-DL05',
      'LSDL7-DL06',
      'LSDL7-LS01',
      'LSDL7-LS02',
      'LSDL7-LS03',
      'LSDL7-LS04',
      'LSDL7-LS05',
      'LSDL7-LS06',
      'LSDL7-LS07',
      'LSDL7-LS08',
      'LSDL7-CD01',
      'LSDL7-CD02',
    ]);
    expect(lichSuVaDiaLi8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'LSDL8-DL01',
      'LSDL8-DL02',
      'LSDL8-DL03',
      'LSDL8-DL04',
      'LSDL8-DL05',
      'LSDL8-LS01',
      'LSDL8-LS02',
      'LSDL8-LS03',
      'LSDL8-LS04',
      'LSDL8-LS05',
      'LSDL8-LS06',
      'LSDL8-LS07',
      'LSDL8-CD01',
      'LSDL8-CD02',
    ]);
    expect(lichSuVaDiaLi9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'LSDL9-DL01',
      'LSDL9-DL02',
      'LSDL9-DL03',
      'LSDL9-DL04',
      'LSDL9-DL05',
      'LSDL9-DL06',
      'LSDL9-DL07',
      'LSDL9-DL08',
      'LSDL9-DL09',
      'LSDL9-DL10',
      'LSDL9-DL11',
      'LSDL9-DL12',
      'LSDL9-LS01',
      'LSDL9-LS02',
      'LSDL9-LS03',
      'LSDL9-LS04',
      'LSDL9-LS05',
      'LSDL9-LS06',
      'LSDL9-LS07',
      'LSDL9-LS08',
      'LSDL9-CD01',
      'LSDL9-CD02',
      'LSDL9-CD03',
    ]);
  });

  it('keeps every Lịch sử và Địa lí card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Lịch sử và Địa lí');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['DL', 'LS', 'CD']).toContain(card.topicCode);
        expect(['Địa lí', 'Lịch sử', 'Chủ đề chung']).toContain(
          card.topicName,
        );
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Lịch sử và Địa lí (cấp trung học cơ sở)',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018, được sửa đổi, bổ sung bởi Thông tư số 17/2025/TT-BGDĐT ngày 12/09/2025',
        );
        expect(card.source.sourceFile).toBe(
          '7. CT_Lich su va Dia li THCS.pdf',
        );
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );
      }
    }
  });

  it('keeps the locked 31/32/7 distribution across Geography, History and common topics', () => {
    const counts = {
      DL: 0,
      LS: 0,
      CD: 0,
    };

    for (const card of allLichSuVaDiaLiCards) {
      if (
        card.topicCode === 'DL' ||
        card.topicCode === 'LS' ||
        card.topicCode === 'CD'
      ) {
        counts[card.topicCode] += 1;
      }
    }

    expect(counts).toEqual({
      DL: 31,
      LS: 32,
      CD: 7,
    });
  });

  it('has no normalized match-key collision within any Lịch sử và Địa lí grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Lịch sử và Địa lí content name as an exact content key', () => {
    for (const card of allLichSuVaDiaLiCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Lịch sử và Địa lí',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Lịch sử và Địa lí canonical content', () => {
    const grade9Card = lichSuVaDiaLi9RequirementKnowledgeCards.find(
      (card) => card.id === 'LSDL9-DL09',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected LSDL9-DL09.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Địa lí',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Lịch sử và Địa lí',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('locks representative TT17/2025 consolidated content and excludes removed grade-9 region keys', () => {
    const grade9Names = lichSuVaDiaLi9RequirementKnowledgeCards.map(
      (card) => card.contentName,
    );

    expect(grade9Names).toContain(
      'Vùng Nam Trung Bộ – Duyên hải Nam Trung Bộ và Tây Nguyên',
    );
    expect(grade9Names).toContain('Vùng Trung du và miền núi phía Bắc');
    expect(grade9Names).toContain('Việt Nam từ năm 1976 đến nay');

    expect(grade9Names).not.toContain('Vùng Duyên hải Nam Trung Bộ');
    expect(grade9Names).not.toContain('Vùng Tây Nguyên');
    expect(grade9Names).not.toContain('Vùng kinh tế trọng điểm Bắc Bộ');
    expect(grade9Names).not.toContain('Vùng kinh tế trọng điểm phía Nam');
  });

  it('does not infer an SGK lesson alias that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Lịch sử và Địa lí',
        gradeLevel: 6,
        lessonName: 'Bài 1. Lịch sử quanh ta',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Lịch sử và Địa lí', () => {
    const card = lichSuVaDiaLi8RequirementKnowledgeCards.find(
      (item) => item.id === 'LSDL8-CD02',
    );

    if (card === undefined) {
      throw new Error('Expected LSDL8-CD02.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Lịch sử và Địa lí',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Lịch sử và Địa lí content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Lịch sử và Địa lí',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Lịch sử và Địa lí',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Công nghệ 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: congNghe6RequirementKnowledgeCards,
      pageFrom: 17,
      pageTo: 18,
    },
    {
      gradeLevel: 7,
      cards: congNghe7RequirementKnowledgeCards,
      pageFrom: 18,
      pageTo: 20,
    },
    {
      gradeLevel: 8,
      cards: congNghe8RequirementKnowledgeCards,
      pageFrom: 20,
      pageTo: 21,
    },
    {
      gradeLevel: 9,
      cards: congNghe9RequirementKnowledgeCards,
      pageFrom: 22,
      pageTo: 29,
    },
  ] as const;

  const allCongNgheCards = [
    ...congNghe6RequirementKnowledgeCards,
    ...congNghe7RequirementKnowledgeCards,
    ...congNghe8RequirementKnowledgeCards,
    ...congNghe9RequirementKnowledgeCards,
  ];

  it('contains exactly the 34 locked curriculum cards by grade', () => {
    expect(congNghe6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'CN6-DS01',
      'CN6-DS02',
      'CN6-DS03',
      'CN6-DS04',
    ]);
    expect(congNghe7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'CN7-SX01',
      'CN7-SX02',
      'CN7-SX03',
      'CN7-SX04',
      'CN7-SX05',
      'CN7-SX06',
    ]);
    expect(congNghe8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'CN8-TK01',
      'CN8-SX01',
      'CN8-DS01',
      'CN8-SX02',
      'CN8-TK02',
    ]);
    expect(congNghe9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'CN9-HN01',
      'CN9-HN02',
      'CN9-HN03',
      'CN9-HN04',
      'CN9-HN05',
      'CN9-HN06',
      'CN9-HN07',
      'CN9-HN08',
      'CN9-HN09',
      'CN9-HN10',
      'CN9-HN11',
      'CN9-HN12',
      'CN9-HN13',
      'CN9-HN14',
      'CN9-HN15',
      'CN9-HN16',
      'CN9-HN17',
      'CN9-HN18',
      'CN9-HN19',
    ]);
  });

  it('keeps every Công nghệ card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Công nghệ');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['DS', 'SX', 'TK', 'HN']).toContain(card.topicCode);
        expect([
          'Công nghệ và đời sống',
          'Lĩnh vực sản xuất chủ yếu',
          'Thiết kế và đổi mới công nghệ',
          'Công nghệ và hướng nghiệp',
        ]).toContain(card.topicName);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Công nghệ',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe('15-CT-Cong-nghe-pdf.pdf');
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 5/8/2/19 distribution across the four Công nghệ strands', () => {
    const counts = {
      DS: 0,
      SX: 0,
      TK: 0,
      HN: 0,
    };

    for (const card of allCongNgheCards) {
      if (
        card.topicCode === 'DS' ||
        card.topicCode === 'SX' ||
        card.topicCode === 'TK' ||
        card.topicCode === 'HN'
      ) {
        counts[card.topicCode] += 1;
      }
    }

    expect(counts).toEqual({
      DS: 5,
      SX: 8,
      TK: 2,
      HN: 19,
    });
  });

  it('locks grade 9 as four career-orientation cards plus exactly fifteen elective experiential modules', () => {
    expect(congNghe9RequirementKnowledgeCards.slice(0, 4).map((card) => card.id)).toEqual([
      'CN9-HN01',
      'CN9-HN02',
      'CN9-HN03',
      'CN9-HN04',
    ]);

    expect(congNghe9RequirementKnowledgeCards.slice(4)).toHaveLength(15);
    expect(congNghe9RequirementKnowledgeCards.map((card) => card.contentName)).toEqual(
      expect.arrayContaining([
        'Lắp đặt mạng điện trong nhà',
        'Gia công gỗ',
        'Trồng cây ăn quả',
        'Nông nghiệp 4.0',
        'Cắt may',
        'Chế biến thực phẩm',
        'Cắm hoa nghệ thuật',
      ]),
    );
  });

  it('has no normalized match-key collision within any Công nghệ grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Công nghệ content name as an exact content key', () => {
    for (const card of allCongNgheCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Công nghệ',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Công nghệ canonical content', () => {
    const grade9Card = congNghe9RequirementKnowledgeCards.find(
      (card) => card.id === 'CN9-HN15',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected CN9-HN15.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Tin học',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Công nghệ',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias that is absent from the locked Công nghệ data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Công nghệ',
        gradeLevel: 6,
        lessonName: 'Bài 1. Nhà ở đối với con người',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Công nghệ', () => {
    const card = congNghe8RequirementKnowledgeCards.find(
      (item) => item.id === 'CN8-TK02',
    );

    if (card === undefined) {
      throw new Error('Expected CN8-TK02.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Công nghệ',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Công nghệ content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Công nghệ',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Công nghệ',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Giáo dục thể chất 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    {
      gradeLevel: 6,
      cards: giaoDucTheChat6RequirementKnowledgeCards,
      pageFrom: 13,
      pageTo: 14,
    },
    {
      gradeLevel: 7,
      cards: giaoDucTheChat7RequirementKnowledgeCards,
      pageFrom: 15,
      pageTo: 16,
    },
    {
      gradeLevel: 8,
      cards: giaoDucTheChat8RequirementKnowledgeCards,
      pageFrom: 16,
      pageTo: 17,
    },
    {
      gradeLevel: 9,
      cards: giaoDucTheChat9RequirementKnowledgeCards,
      pageFrom: 18,
      pageTo: 19,
    },
  ] as const;

  const allGiaoDucTheChatCards = [
    ...giaoDucTheChat6RequirementKnowledgeCards,
    ...giaoDucTheChat7RequirementKnowledgeCards,
    ...giaoDucTheChat8RequirementKnowledgeCards,
    ...giaoDucTheChat9RequirementKnowledgeCards,
  ];

  it('contains exactly the 24 locked curriculum cards by grade', () => {
    expect(giaoDucTheChat6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDTC6-KT01',
      'GDTC6-VD01',
      'GDTC6-VD02',
      'GDTC6-VD03',
      'GDTC6-VD04',
      'GDTC6-TT01',
    ]);
    expect(giaoDucTheChat7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDTC7-KT01',
      'GDTC7-VD01',
      'GDTC7-VD02',
      'GDTC7-VD03',
      'GDTC7-VD04',
      'GDTC7-TT01',
    ]);
    expect(giaoDucTheChat8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDTC8-KT01',
      'GDTC8-VD01',
      'GDTC8-VD02',
      'GDTC8-VD03',
      'GDTC8-VD04',
      'GDTC8-TT01',
    ]);
    expect(giaoDucTheChat9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDTC9-KT01',
      'GDTC9-VD01',
      'GDTC9-VD02',
      'GDTC9-VD03',
      'GDTC9-VD04',
      'GDTC9-TT01',
    ]);
  });

  it('keeps every Giáo dục thể chất card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Giáo dục thể chất');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['KT', 'VD', 'TT']).toContain(card.topicCode);
        expect([
          'Kiến thức chung về Giáo dục thể chất',
          'Vận động cơ bản',
          'Thể thao tự chọn',
        ]).toContain(card.topicName);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe(
          'Chương trình giáo dục phổ thông môn Giáo dục thể chất',
        );
        expect(card.source.legalBasis).toBe(
          'Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018',
        );
        expect(card.source.sourceFile).toBe(
          '19-CT-Giao-duc-the-chat-pdf.pdf',
        );
        expect(card.source.pageFrom).toBeGreaterThanOrEqual(pack.pageFrom);
        expect(card.source.pageTo).toBeLessThanOrEqual(pack.pageTo);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(
          card.source.pageFrom,
        );

        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 4/16/4 distribution across the three Giáo dục thể chất strands', () => {
    const counts = {
      KT: 0,
      VD: 0,
      TT: 0,
    };

    for (const card of allGiaoDucTheChatCards) {
      if (
        card.topicCode === 'KT' ||
        card.topicCode === 'VD' ||
        card.topicCode === 'TT'
      ) {
        counts[card.topicCode] += 1;
      }
    }

    expect(counts).toEqual({
      KT: 4,
      VD: 16,
      TT: 4,
    });
  });

  it('keeps exactly one generic Thể thao tự chọn card per grade and no sport-specific canonical cards', () => {
    const sportSpecificContentNames = [
      'Điền kinh',
      'Bơi',
      'Bóng đá',
      'Bóng chuyền',
      'Bóng rổ',
      'Cầu lông',
      'Đá cầu',
      'Bóng bàn',
      'Võ',
      'Khiêu vũ thể thao',
      'Thể dục nhịp điệu',
    ];

    for (const pack of gradePacks) {
      const optionalSportCards = pack.cards.filter(
        (card) => card.topicCode === 'TT',
      );

      expect(optionalSportCards).toHaveLength(1);
      expect(optionalSportCards[0]?.contentName).toBe('Thể thao tự chọn');
    }

    expect(
      allGiaoDucTheChatCards.some((card) =>
        sportSpecificContentNames.includes(card.contentName),
      ),
    ).toBe(false);
  });

  it('has no normalized match-key collision within any Giáo dục thể chất grade', () => {
    for (const pack of gradePacks) {
      expect(
        findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards),
      ).toEqual([]);
    }
  });

  it('registers every canonical Giáo dục thể chất content name as an exact content key', () => {
    for (const card of allGiaoDucTheChatCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });

      expect(result.status).toBe('MATCHED');

      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }

      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard-gating for Giáo dục thể chất canonical content', () => {
    const grade9Card = giaoDucTheChat9RequirementKnowledgeCards.find(
      (card) => card.id === 'GDTC9-VD02',
    );

    if (grade9Card === undefined) {
      throw new Error('Expected GDTC9-VD02.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Thể dục',
        gradeLevel: 9,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: 8,
        lessonName: grade9Card.contentName,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not infer an SGK lesson alias or a sport choice that is absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: 6,
        lessonName: 'Bài 1. Kĩ thuật xuất phát thấp',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: 8,
        lessonName: 'Bóng đá',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('does not perform fuzzy or contains matching for Giáo dục thể chất', () => {
    const card = giaoDucTheChat8RequirementKnowledgeCards.find(
      (item) => item.id === 'GDTC8-VD02',
    );

    if (card === undefined) {
      throw new Error('Expected GDTC8-VD02.');
    }

    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });

  it('fails closed for unknown Giáo dục thể chất content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Giáo dục thể chất',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Giáo dục thể chất',
      }),
    ).toEqual({
      status: 'NO_MATCH',
    });
  });
});

describe('Nghệ thuật (Âm nhạc, Mĩ thuật) 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    { gradeLevel: 6, cards: ngheThuat6RequirementKnowledgeCards },
    { gradeLevel: 7, cards: ngheThuat7RequirementKnowledgeCards },
    { gradeLevel: 8, cards: ngheThuat8RequirementKnowledgeCards },
    { gradeLevel: 9, cards: ngheThuat9RequirementKnowledgeCards },
  ] as const;

  const allNgheThuatCards = gradePacks.flatMap((pack) => [...pack.cards]);

  it('contains exactly 34 locked cards with the 8/8/9/9 grade distribution', () => {
    expect(ngheThuat6RequirementKnowledgeCards).toHaveLength(8);
    expect(ngheThuat7RequirementKnowledgeCards).toHaveLength(8);
    expect(ngheThuat8RequirementKnowledgeCards).toHaveLength(9);
    expect(ngheThuat9RequirementKnowledgeCards).toHaveLength(9);
    expect(allNgheThuatCards).toHaveLength(34);
    expect(ngheThuat6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'NT6-AN-H01',
      'NT6-AN-NG01',
      'NT6-AN-DN01',
      'NT6-AN-NC01',
      'NT6-AN-LT01',
      'NT6-AN-TT01',
      'NT6-MT-TH01',
      'NT6-MT-UD01',
    ]);
    expect(ngheThuat7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'NT7-AN-H01',
      'NT7-AN-NG01',
      'NT7-AN-DN01',
      'NT7-AN-NC01',
      'NT7-AN-LT01',
      'NT7-AN-TT01',
      'NT7-MT-TH01',
      'NT7-MT-UD01',
    ]);
    expect(ngheThuat8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'NT8-AN-H01',
      'NT8-AN-NG01',
      'NT8-AN-DN01',
      'NT8-AN-NC01',
      'NT8-AN-LT01',
      'NT8-AN-TT01',
      'NT8-MT-TH01',
      'NT8-MT-UD01',
      'NT8-MT-HN01',
    ]);
    expect(ngheThuat9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'NT9-AN-H01',
      'NT9-AN-NG01',
      'NT9-AN-DN01',
      'NT9-AN-NC01',
      'NT9-AN-LT01',
      'NT9-AN-TT01',
      'NT9-MT-TH01',
      'NT9-MT-UD01',
      'NT9-MT-HN01',
    ]);
  });

  it('keeps every Nghệ thuật card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Nghệ thuật');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['AN-H', 'AN-NG', 'AN-DN', 'AN-NC', 'AN-LT', 'AN-TT', 'MT-TH', 'MT-UD', 'MT-HN']).toContain(card.topicCode);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect([
          'Chương trình giáo dục phổ thông môn Âm nhạc',
          'Chương trình giáo dục phổ thông môn Mĩ thuật',
        ]).toContain(card.source.title);
        expect(card.source.legalBasis).toBe('Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018');
        expect([
          '17-CT-Am-nhac-pdf.pdf',
          '18-CT-Mi-thuat-pdf.pdf',
        ]).toContain(card.source.sourceFile);
        expect(card.source.pageTo).toBeGreaterThanOrEqual(card.source.pageFrom);
        for (const requirement of card.suggestedRequirements) {
          expect(requirement.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps the locked 24 Music / 10 Fine Arts distribution and exact strand counts', () => {
    const counts = {
      'AN-H': 0,
      'AN-NG': 0,
      'AN-DN': 0,
      'AN-NC': 0,
      'AN-LT': 0,
      'AN-TT': 0,
      'MT-TH': 0,
      'MT-UD': 0,
      'MT-HN': 0,
    };
    for (const card of allNgheThuatCards) {
      if (card.topicCode in counts) {
        counts[card.topicCode as keyof typeof counts] += 1;
      }
    }
    expect(counts).toEqual({
      'AN-H': 4,
      'AN-NG': 4,
      'AN-DN': 4,
      'AN-NC': 4,
      'AN-LT': 4,
      'AN-TT': 4,
      'MT-TH': 4,
      'MT-UD': 4,
      'MT-HN': 2,
    });
    expect(allNgheThuatCards.filter((card) => card.topicCode.startsWith('AN-'))).toHaveLength(24);
    expect(allNgheThuatCards.filter((card) => card.topicCode.startsWith('MT-'))).toHaveLength(10);
  });

  it('locks exactly six Music content groups in every grade', () => {
    for (const pack of gradePacks) {
      expect(pack.cards.filter((card) => card.topicCode.startsWith('AN-')).map((card) => card.topicCode)).toEqual([
        'AN-H',
        'AN-NG',
        'AN-DN',
        'AN-NC',
        'AN-LT',
        'AN-TT',
      ]);
    }
  });

  it('locks Fine Arts as 2/2/3/3 cards and career themes only in grades 8-9', () => {
    expect(ngheThuat6RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('MT-'))).toHaveLength(2);
    expect(ngheThuat7RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('MT-'))).toHaveLength(2);
    expect(ngheThuat8RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('MT-'))).toHaveLength(3);
    expect(ngheThuat9RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('MT-'))).toHaveLength(3);
    expect(ngheThuat6RequirementKnowledgeCards.some((card) => card.topicCode === 'MT-HN')).toBe(false);
    expect(ngheThuat7RequirementKnowledgeCards.some((card) => card.topicCode === 'MT-HN')).toBe(false);
    expect(ngheThuat8RequirementKnowledgeCards.find((card) => card.topicCode === 'MT-HN')?.contentName).toBe('Mĩ thuật – Chủ đề hướng nghiệp: Mĩ thuật tạo hình và ngành nghề');
    expect(ngheThuat9RequirementKnowledgeCards.find((card) => card.topicCode === 'MT-HN')?.contentName).toBe('Mĩ thuật – Chủ đề hướng nghiệp: Mĩ thuật ứng dụng và ngành nghề');
  });

  it('has no normalized match-key collision within any Nghệ thuật grade', () => {
    for (const pack of gradePacks) {
      expect(findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards)).toEqual([]);
    }
  });

  it('registers every canonical Nghệ thuật content name as an exact content key', () => {
    for (const card of allNgheThuatCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nghệ thuật',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });
      expect(result.status).toBe('MATCHED');
      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }
      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps the combined subject and grade hard gates', () => {
    const card = ngheThuat9RequirementKnowledgeCards.find((item) => item.id === 'NT9-MT-HN01');
    if (card === undefined) {
      throw new Error('Expected NT9-MT-HN01.');
    }
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Âm nhạc',
        gradeLevel: 9,
        lessonName: card.contentName,
      }),
    ).toEqual({ status: 'NO_MATCH' });
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Mĩ thuật',
        gradeLevel: 9,
        lessonName: card.contentName,
      }),
    ).toEqual({ status: 'NO_MATCH' });
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nghệ thuật',
        gradeLevel: 8,
        lessonName: card.contentName,
      }),
    ).toEqual({ status: 'NO_MATCH' });
  });

  it('does not infer SGK lesson names that are absent from the locked data pack', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nghệ thuật',
        gradeLevel: 6,
        lessonName: 'Bài 1. Hát một bài hát trong sách giáo khoa',
      }),
    ).toEqual({ status: 'NO_MATCH' });
  });

  it('does not perform fuzzy or contains matching for Nghệ thuật', () => {
    const card = ngheThuat8RequirementKnowledgeCards.find((item) => item.id === 'NT8-AN-H01');
    if (card === undefined) {
      throw new Error('Expected NT8-AN-H01.');
    }
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nghệ thuật',
        gradeLevel: 8,
        lessonName: `${card.contentName} nâng cao`,
      }),
    ).toEqual({ status: 'NO_MATCH' });
  });

  it('fails closed for unknown Nghệ thuật content', () => {
    expect(
      matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nghệ thuật',
        gradeLevel: 7,
        lessonName: 'Nội dung chưa có trong kho tri thức Nghệ thuật',
      }),
    ).toEqual({ status: 'NO_MATCH' });
  });
});

describe('Nội dung giáo dục của địa phương Đắk Lắk - Phú Yên 6-9 data pack', () => {
  const gradePacks = [
    { gradeLevel: 6, cards: giaoDucDiaPhuong6RequirementKnowledgeCards },
    { gradeLevel: 7, cards: giaoDucDiaPhuong7RequirementKnowledgeCards },
    { gradeLevel: 8, cards: giaoDucDiaPhuong8RequirementKnowledgeCards },
    { gradeLevel: 9, cards: giaoDucDiaPhuong9RequirementKnowledgeCards },
  ] as const;

  const allLocalCards = gradePacks.flatMap((pack) => [...pack.cards]);

  it('contains exactly 45 selected cards with the locked 11/12/11/11 distribution', () => {
    expect(giaoDucDiaPhuong6RequirementKnowledgeCards).toHaveLength(11);
    expect(giaoDucDiaPhuong7RequirementKnowledgeCards).toHaveLength(12);
    expect(giaoDucDiaPhuong8RequirementKnowledgeCards).toHaveLength(11);
    expect(giaoDucDiaPhuong9RequirementKnowledgeCards).toHaveLength(11);
    expect(allLocalCards).toHaveLength(45);
    expect(giaoDucDiaPhuong6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDDP6-DL-VH01',
      'GDDP6-DL-VH02',
      'GDDP6-DL-VH03',
      'GDDP6-PY-VH01',
      'GDDP6-PY-VH02',
      'GDDP6-PY-VH03',
      'GDDP6-PY-VH04',
      'GDDP6-DL-DK01',
      'GDDP6-DL-DK02',
      'GDDP6-PY-DK01',
      'GDDP6-DL-XM01',
    ]);
    expect(giaoDucDiaPhuong7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDDP7-DL-VH01',
      'GDDP7-DL-VH02',
      'GDDP7-DL-VH03',
      'GDDP7-PY-VH01',
      'GDDP7-PY-VH02',
      'GDDP7-PY-VH03',
      'GDDP7-PY-VH04',
      'GDDP7-DL-DK01',
      'GDDP7-DL-DK02',
      'GDDP7-PY-DK01',
      'GDDP7-DL-XM01',
      'GDDP7-DL-XM02',
    ]);
    expect(giaoDucDiaPhuong8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDDP8-DL-VH01',
      'GDDP8-DL-VH02',
      'GDDP8-DL-VH03',
      'GDDP8-DL-VH04',
      'GDDP8-PY-VH01',
      'GDDP8-PY-VH02',
      'GDDP8-PY-VH03',
      'GDDP8-DL-DK01',
      'GDDP8-DL-DK02',
      'GDDP8-PY-DK01',
      'GDDP8-DL-XM01',
    ]);
    expect(giaoDucDiaPhuong9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'GDDP9-DL-VH01',
      'GDDP9-DL-VH02',
      'GDDP9-DL-VH03',
      'GDDP9-DL-VH04',
      'GDDP9-PY-VH01',
      'GDDP9-PY-VH02',
      'GDDP9-PY-VH03',
      'GDDP9-DL-DK01',
      'GDDP9-DL-DK02',
      'GDDP9-PY-DK01',
      'GDDP9-DL-XM01',
    ]);
  });

  it('keeps every selected card concise and provenance-backed with only deterministic Bài-prefix compatibility aliases', () => {
    const dakLakCards = allLocalCards.filter((card) => card.id.includes('-DL-'));
    const phuYenCards = allLocalCards.filter((card) => card.id.includes('-PY-'));

    expect(dakLakCards).toHaveLength(27);
    expect(phuYenCards).toHaveLength(18);

    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Nội dung giáo dục của địa phương');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['VHLS', 'DLKH', 'CTXHMT']).toContain(card.topicCode);
        expect(card.suggestedRequirements).toHaveLength(3);
        expect(card.source.title).toBe('Phụ lục II. Cấp trung học cơ sở — nội dung giáo dục địa phương tỉnh Đắk Lắk sau hợp nhất');
        expect(card.source.sourceFile).toBe('THCS.pdf');

        if (card.id.includes('-DL-')) {
          const compatibilityAlias = card.contentName
            .replace(/^Bài\s+\d+\s*:\s*/u, '')
            .trim();

          expect(card.aliases).toEqual([compatibilityAlias]);
        } else {
          expect(card.aliases).toEqual([]);
        }
      }
    }

    expect(allLocalCards.reduce((total, card) => total + card.aliases.length, 0)).toBe(27);
  });

  it('locks the selected 27 Đắk Lắk / 18 Phú Yên and 28/12/5 field distribution', () => {
    const dakLak = allLocalCards.filter((card) => card.id.includes('-DL-'));
    const phuYen = allLocalCards.filter((card) => card.id.includes('-PY-'));
    expect(dakLak).toHaveLength(27);
    expect(phuYen).toHaveLength(18);
    expect(allLocalCards.filter((card) => card.topicCode === 'VHLS')).toHaveLength(28);
    expect(allLocalCards.filter((card) => card.topicCode === 'DLKH')).toHaveLength(12);
    expect(allLocalCards.filter((card) => card.topicCode === 'CTXHMT')).toHaveLength(5);
  });

  it('has no normalized match-key collision within any grade', () => {
    for (const pack of gradePacks) {
      expect(findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards)).toEqual([]);
    }
  });

  it('matches every selected canonical bài/chủ đề under the existing lesson-name normalization contract', () => {
    for (const card of allLocalCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Nội dung giáo dục của địa phương',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });
      expect(result.status).toBe('MATCHED');
      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }
      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe(card.id.includes('-DL-') ? 'ALIAS' : 'CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard gates', () => {
    const card = giaoDucDiaPhuong9RequirementKnowledgeCards[0];
    if (card === undefined) {
      throw new Error('Expected a grade 9 local education requirement knowledge card.');
    }
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Giáo dục địa phương',
      gradeLevel: 9,
      lessonName: card.contentName,
    })).toEqual({ status: 'NO_MATCH' });
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Nội dung giáo dục của địa phương',
      gradeLevel: 8,
      lessonName: card.contentName,
    })).toEqual({ status: 'NO_MATCH' });
  });

  it('does not register topics excluded by the post-merger Appendix II selection', () => {
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Nội dung giáo dục của địa phương',
      gradeLevel: 6,
      lessonName: 'Bài 2: Nhà sàn dài của người Êđê và nhà trệt dài của người Mnông ở Đắk Lắk',
    })).toEqual({ status: 'NO_MATCH' });
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Nội dung giáo dục của địa phương',
      gradeLevel: 6,
      lessonName: 'Chủ đề 4: Phong tục đón Tết cổ truyền ở Phú Yên',
    })).toEqual({ status: 'NO_MATCH' });
  });

  it('does not perform fuzzy or contains matching', () => {
    const card = giaoDucDiaPhuong8RequirementKnowledgeCards[0];
    if (card === undefined) {
      throw new Error('Expected a grade 8 local education requirement knowledge card.');
    }
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Nội dung giáo dục của địa phương',
      gradeLevel: 8,
      lessonName: `${card.contentName} mở rộng`,
    })).toEqual({ status: 'NO_MATCH' });
  });

  it('fails closed for unknown local content', () => {
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Nội dung giáo dục của địa phương',
      gradeLevel: 7,
      lessonName: 'Nội dung chưa có trong Phụ lục II',
    })).toEqual({ status: 'NO_MATCH' });
  });
});

describe('Hoạt động trải nghiệm, hướng nghiệp 6-9 PL I requirement knowledge data pack', () => {
  const gradePacks = [
    { gradeLevel: 6, cards: hoatDongTraiNghiemHuongNghiep6RequirementKnowledgeCards },
    { gradeLevel: 7, cards: hoatDongTraiNghiemHuongNghiep7RequirementKnowledgeCards },
    { gradeLevel: 8, cards: hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards },
    { gradeLevel: 9, cards: hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards },
  ] as const;

  const allHDTNHNCards = gradePacks.flatMap((pack) => [...pack.cards]);

  it('contains exactly 36 locked cards with the 8/8/10/10 grade distribution', () => {
    expect(hoatDongTraiNghiemHuongNghiep6RequirementKnowledgeCards).toHaveLength(8);
    expect(hoatDongTraiNghiemHuongNghiep7RequirementKnowledgeCards).toHaveLength(8);
    expect(hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards).toHaveLength(10);
    expect(hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards).toHaveLength(10);
    expect(allHDTNHNCards).toHaveLength(36);
    expect(hoatDongTraiNghiemHuongNghiep6RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'HDTN6-BT-KP01',
      'HDTN6-BT-RL01',
      'HDTN6-XH-GD01',
      'HDTN6-XH-NT01',
      'HDTN6-XH-CD01',
      'HDTN6-TN-CQ01',
      'HDTN6-TN-MT01',
      'HDTN6-HN-TN01',
    ]);
    expect(hoatDongTraiNghiemHuongNghiep7RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'HDTN7-BT-KP01',
      'HDTN7-BT-RL01',
      'HDTN7-XH-GD01',
      'HDTN7-XH-NT01',
      'HDTN7-XH-CD01',
      'HDTN7-TN-CQ01',
      'HDTN7-TN-MT01',
      'HDTN7-HN-TN01',
    ]);
    expect(hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'HDTN8-BT-KP01',
      'HDTN8-BT-RL01',
      'HDTN8-XH-GD01',
      'HDTN8-XH-NT01',
      'HDTN8-XH-CD01',
      'HDTN8-TN-CQ01',
      'HDTN8-TN-MT01',
      'HDTN8-HN-TN01',
      'HDTN8-HN-RL01',
      'HDTN8-HN-LC01',
    ]);
    expect(hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards.map((card) => card.id)).toEqual([
      'HDTN9-BT-KP01',
      'HDTN9-BT-RL01',
      'HDTN9-XH-GD01',
      'HDTN9-XH-NT01',
      'HDTN9-XH-CD01',
      'HDTN9-TN-CQ01',
      'HDTN9-TN-MT01',
      'HDTN9-HN-TN01',
      'HDTN9-HN-RL01',
      'HDTN9-HN-LC01',
    ]);
  });

  it('keeps every HĐTN,HN card concise, provenance-backed, and free of SGK aliases', () => {
    for (const pack of gradePacks) {
      for (const card of pack.cards) {
        expect(card.subjectName).toBe('Hoạt động trải nghiệm, hướng nghiệp');
        expect(card.gradeLevel).toBe(pack.gradeLevel);
        expect(['BT-KP', 'BT-RL', 'XH-GD', 'XH-NT', 'XH-CD', 'TN-CQ', 'TN-MT', 'HN-TN', 'HN-RL', 'HN-LC']).toContain(card.topicCode);
        expect(card.aliases).toEqual([]);
        expect(card.suggestedRequirements.length).toBeGreaterThanOrEqual(1);
        expect(card.suggestedRequirements.length).toBeLessThanOrEqual(4);
        expect(card.source.title).toBe('Chương trình giáo dục phổ thông Hoạt động trải nghiệm và Hoạt động trải nghiệm, hướng nghiệp');
        expect(card.source.legalBasis).toBe('Thông tư số 32/2018/TT-BGDĐT ngày 26/12/2018');
        expect(card.source.sourceFile).toBe('20-CT-Hoat-dong-trai-nghiem-pdf.pdf');
        expect(card.source.pageTo).toBeGreaterThanOrEqual(card.source.pageFrom);
      }
    }
  });

  it('locks the 8/12/8/8 distribution across the four curriculum strands', () => {
    expect(allHDTNHNCards.filter((card) => card.topicCode.startsWith('BT-'))).toHaveLength(8);
    expect(allHDTNHNCards.filter((card) => card.topicCode.startsWith('XH-'))).toHaveLength(12);
    expect(allHDTNHNCards.filter((card) => card.topicCode.startsWith('TN-'))).toHaveLength(8);
    expect(allHDTNHNCards.filter((card) => card.topicCode.startsWith('HN-'))).toHaveLength(8);
  });

  it('keeps career exploration only in grades 6-7 and the full three-branch career structure in grades 8-9', () => {
    expect(hoatDongTraiNghiemHuongNghiep6RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('HN-')).map((card) => card.topicCode)).toEqual(['HN-TN']);
    expect(hoatDongTraiNghiemHuongNghiep7RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('HN-')).map((card) => card.topicCode)).toEqual(['HN-TN']);
    expect(hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('HN-')).map((card) => card.topicCode)).toEqual(['HN-TN', 'HN-RL', 'HN-LC']);
    expect(hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards.filter((card) => card.topicCode.startsWith('HN-')).map((card) => card.topicCode)).toEqual(['HN-TN', 'HN-RL', 'HN-LC']);
  });

  it('has no normalized match-key collision within any grade', () => {
    for (const pack of gradePacks) {
      expect(findSubjectGroupPlanPl1RequirementKnowledgeCollisions(pack.cards)).toEqual([]);
    }
  });

  it('registers every canonical curriculum activity name as exact CONTENT_NAME', () => {
    for (const card of allHDTNHNCards) {
      const result = matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
        gradeLevel: card.gradeLevel,
        lessonName: card.contentName,
      });
      expect(result.status).toBe('MATCHED');
      if (result.status !== 'MATCHED') {
        throw new Error(`Expected MATCHED for ${card.id}.`);
      }
      expect(result.card.id).toBe(card.id);
      expect(result.matchedBy).toBe('CONTENT_NAME');
    }
  });

  it('keeps subject and grade hard gates without rejecting valid cross-grade canonical names', () => {
    const grade9CareerDecisionCard =
      hoatDongTraiNghiemHuongNghiep9RequirementKnowledgeCards[9];
    if (grade9CareerDecisionCard === undefined) {
      throw new Error('Expected the grade 9 career-decision requirement knowledge card.');
    }

    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm',
      gradeLevel: 9,
      lessonName: grade9CareerDecisionCard.contentName,
    })).toEqual({ status: 'NO_MATCH' });

    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
      gradeLevel: 7,
      lessonName: grade9CareerDecisionCard.contentName,
    })).toEqual({ status: 'NO_MATCH' });

    const sharedGrade8Result = matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
      gradeLevel: 8,
      lessonName: 'Hoạt động khám phá bản thân',
    });

    expect(sharedGrade8Result.status).toBe('MATCHED');
    if (sharedGrade8Result.status !== 'MATCHED') {
      throw new Error('Expected grade 8 shared canonical activity to MATCH.');
    }
    expect(sharedGrade8Result.card.id).toBe('HDTN8-BT-KP01');
  });

  it('does not register textbook-specific topic names as canonical aliases', () => {
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
      gradeLevel: 6,
      lessonName: 'Em với nhà trường',
    })).toEqual({ status: 'NO_MATCH' });
  });

  it('does not treat organization types as parallel requirement cards', () => {
    for (const lessonName of ['Sinh hoạt dưới cờ', 'Sinh hoạt lớp', 'Hoạt động giáo dục theo chủ đề', 'Hoạt động câu lạc bộ']) {
      expect(matchSubjectGroupPlanPl1RequirementKnowledge({
        subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
        gradeLevel: 7,
        lessonName,
      })).toEqual({ status: 'NO_MATCH' });
    }
  });

  it('does not perform fuzzy or contains matching', () => {
    const card = hoatDongTraiNghiemHuongNghiep8RequirementKnowledgeCards[0];
    if (card === undefined) {
      throw new Error('Expected a grade 8 experiential-career requirement knowledge card.');
    }
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
      gradeLevel: 8,
      lessonName: `${card.contentName} mở rộng`,
    })).toEqual({ status: 'NO_MATCH' });
  });

  it('fails closed for unknown HĐTN,HN content', () => {
    expect(matchSubjectGroupPlanPl1RequirementKnowledge({
      subjectName: 'Hoạt động trải nghiệm, hướng nghiệp',
      gradeLevel: 9,
      lessonName: 'Nội dung chưa có trong kho tri thức HĐTN,HN',
    })).toEqual({ status: 'NO_MATCH' });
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
    requirementRefs: [`SR-${id}-01`],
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

  it('keeps stable requirement refs aligned and globally unique across all 550 cards', () => {
    const refs = subjectGroupPlanPl1RequirementKnowledgeCards.flatMap(
      (card) => card.requirementRefs,
    );

    expect(subjectGroupPlanPl1RequirementKnowledgeCards).toHaveLength(550);
    expect(new Set(refs).size).toBe(refs.length);

    for (const card of subjectGroupPlanPl1RequirementKnowledgeCards) {
      expect(card.requirementRefs).toHaveLength(card.suggestedRequirements.length);

      card.requirementRefs.forEach((ref, index) => {
        expect(ref).toBe(`SR-${card.id}-${String(index + 1).padStart(2, '0')}`);
      });
    }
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
      requirementRefs: ['SR-INVALID-01'],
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
