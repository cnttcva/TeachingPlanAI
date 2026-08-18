import type {
  EducationPlanStructuredContent,
  SubjectGroupPlanAggregationGroup,
} from '@teaching-plan-ai/contracts';

import { projectSubjectGroupPlanPl1 } from './subject-group-plan-pl1-projection';

function createContent(
  distribution: EducationPlanStructuredContent['distribution'],
  electiveTopics: EducationPlanStructuredContent['electiveTopics'] = [],
  otherDuties: EducationPlanStructuredContent['otherDuties'] = [],
): EducationPlanStructuredContent {
  return {
    schemaVersion: 'PL3/v1',
    distribution,
    electiveTopics,
    otherDuties,
  };
}

function createGroup(
  subjectName: string,
  gradeLevel: number,
  canonicalContent: EducationPlanStructuredContent | null,
): SubjectGroupPlanAggregationGroup {
  return {
    subjectName,
    gradeLevel,
    status: canonicalContent === null ? 'CONFLICT' : 'SINGLE',
    sources: [],
    canonicalContent,
  };
}

describe('projectSubjectGroupPlanPl1', () => {
  it('projects deterministic PL III distribution and elective topics without inventing PL I data', () => {
    const content = createContent(
      [
        {
          lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
          periods: 2,
          timing: 'Tuần 1',
          teachingEquipment: 'Máy tính, máy chiếu',
          teachingLocation: 'Phòng Tin học',
        },
      ],
      [
        {
          topicName: 'Chuyên đề tự chọn',
          periods: 3,
          timing: 'Tuần 20',
          teachingEquipment: 'Máy tính',
          teachingLocation: 'Phòng Tin học',
        },
      ],
      ['Bồi dưỡng học sinh giỏi'],
    );

    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 6, content),
    ]);

    expect(result).toEqual({
      structuredContent: {
        schemaVersion: 'PL1/v1',
        documents: [
          {
            subjectName: 'Tin học',
            gradeLevel: 6,
            situation: {
              classCount: null,
              studentCount: null,
              electiveStudentCount: null,
              teachingStaff: {
                teacherCount: null,
                collegeCount: null,
                universityCount: null,
                postgraduateCount: null,
                professionalStandard: {
                  good: null,
                  fair: null,
                  satisfactory: null,
                  unsatisfactory: null,
                },
              },
              equipment: [],
              facilities: [],
            },
            distribution: [
              {
                lessonName: 'Bài 1. Tìm kiếm thông tin trên Internet',
                periods: 2,
                requirements: [],
              },
            ],
            electiveTopics: [
              {
                topicName: 'Chuyên đề tự chọn',
                periods: 3,
                requirements: [],
              },
            ],
            periodicAssessments: [],
            otherContents: [],
          },
        ],
      },
      issues: [],
    });
  });

  it('recognizes the four strict periodic-assessment variants while retaining every PL III distribution row', () => {
    const content = createContent([
      {
        lessonName: 'Kiểm tra đánh giá giữa kỳ I',
        periods: 1,
        timing: 'Tuần 9',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
      {
        lessonName: 'Kiểm tra đánh giá cuối học kì I',
        periods: 1,
        timing: 'Tuần 17',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
      {
        lessonName: 'Kiểm tra đánh giá giữa học kỳ II',
        periods: 1,
        timing: 'Tuần 26',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
      {
        lessonName: 'Đánh giá cuối học kì 2',
        periods: 1,
        timing: 'Tuần 34',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
    ]);

    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 7, content),
    ]);

    expect(result.issues).toEqual([]);

    expect(
      result.structuredContent?.documents[0]?.distribution.map(
        (item) => item.lessonName,
      ),
    ).toEqual([
      'Kiểm tra đánh giá giữa kỳ I',
      'Kiểm tra đánh giá cuối học kì I',
      'Kiểm tra đánh giá giữa học kỳ II',
      'Đánh giá cuối học kì 2',
    ]);

    expect(
      result.structuredContent?.documents[0]?.periodicAssessments,
    ).toEqual([
      {
        type: 'MIDTERM_1',
        duration: '',
        timing: 'Tuần 9',
        requirements: [],
        format: '',
      },
      {
        type: 'FINAL_1',
        duration: '',
        timing: 'Tuần 17',
        requirements: [],
        format: '',
      },
      {
        type: 'MIDTERM_2',
        duration: '',
        timing: 'Tuần 26',
        requirements: [],
        format: '',
      },
      {
        type: 'FINAL_2',
        duration: '',
        timing: 'Tuần 34',
        requirements: [],
        format: '',
      },
    ]);
  });

  it(
    'recognizes the real English periodic-assessment rows deterministically',
    () => {
      const content = createContent([
        {
          lessonName: 'Review for the midterm test',
          periods: 1,
          timing: 'Tuần 9 Tiết 25',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The midterm test',
          periods: 2,
          timing: 'Tuần 9 Tiết 26, 27',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'Correct the the midterm test',
          periods: 1,
          timing: 'Tuần 11 Tiết 31',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The 1st term written test',
          periods: 2,
          timing: 'Tuần 17 Tiết 50, 51',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The 1st term speaking test',
          periods: 2,
          timing: 'Tuần 18 Tiết 52, 53',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'Review for the midterm test',
          periods: 1,
          timing: 'Tuần 25 Tiết 75',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The midterm test',
          periods: 2,
          timing: 'Tuần 26 Tiết 76, 77',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'Correct the midterm test',
          periods: 1,
          timing: 'Tuần 26 Tiết 78',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The 2nd term written test',
          periods: 2,
          timing: 'Tuần 34 Tiết 101, 102',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'The 2nd term speaking test',
          periods: 2,
          timing: 'Tuần 35 Tiết 103, 104',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
        {
          lessonName: 'Correct the 2nd term test',
          periods: 1,
          timing: 'Tuần 35 Tiết 105',
          teachingEquipment: '',
          teachingLocation: 'Lớp học',
        },
      ]);

      const result = projectSubjectGroupPlanPl1([
        createGroup('Tiếng Anh', 6, content),
      ]);

      expect(result.issues).toEqual([]);

      expect(
        result.structuredContent?.documents[0]?.distribution.map(
          (item) => item.lessonName,
        ),
      ).toEqual(content.distribution.map((item) => item.lessonName));

      expect(
        result.structuredContent?.documents[0]?.periodicAssessments,
      ).toEqual([
        {
          type: 'MIDTERM_1',
          duration: '',
          timing: 'Tuần 9 Tiết 26, 27',
          requirements: [],
          format: '',
        },
        {
          type: 'FINAL_1',
          duration: '',
          timing: 'Tuần 17 Tiết 50, 51',
          requirements: [],
          format: '',
        },
        {
          type: 'MIDTERM_2',
          duration: '',
          timing: 'Tuần 26 Tiết 76, 77',
          requirements: [],
          format: '',
        },
        {
          type: 'FINAL_2',
          duration: '',
          timing: 'Tuần 34 Tiết 101, 102',
          requirements: [],
          format: '',
        },
      ]);
    },
  );

  it('does not misclassify lesson names that merely contain evaluation vocabulary', () => {
    const content = createContent([
      {
        lessonName: 'Bài 2. Đánh giá thông tin trên Internet',
        periods: 2,
        timing: 'Tuần 2',
        teachingEquipment: 'Máy tính',
        teachingLocation: 'Phòng Tin học',
      },
      {
        lessonName: 'Bài 3. Kiểm tra độ tin cậy của nguồn thông tin',
        periods: 2,
        timing: 'Tuần 3',
        teachingEquipment: 'Máy tính',
        teachingLocation: 'Phòng Tin học',
      },
    ]);

    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 6, content),
    ]);

    expect(result.issues).toEqual([]);

    expect(
      result.structuredContent?.documents[0]?.periodicAssessments,
    ).toEqual([]);
  });

  it('fails closed for duplicate periodic assessment types', () => {
    const content = createContent([
      {
        lessonName: 'Kiểm tra giữa học kỳ I',
        periods: 1,
        timing: 'Tuần 8',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
      {
        lessonName: 'Kiểm tra đánh giá giữa kì 1',
        periods: 1,
        timing: 'Tuần 9',
        teachingEquipment: '',
        teachingLocation: 'Phòng học',
      },
    ]);

    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 7, content),
    ]);

    expect(result).toEqual({
      structuredContent: null,
      issues: [
        {
          type: 'DUPLICATE_PERIODIC_ASSESSMENT',
          subjectName: 'Tin học',
          gradeLevel: 7,
          assessmentType: 'MIDTERM_1',
        },
      ],
    });
  });

  it('fails closed when an aggregation group has no canonical content', () => {
    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 6, null),
    ]);

    expect(result).toEqual({
      structuredContent: null,
      issues: [
        {
          type: 'UNRESOLVED_GROUP_CONFLICT',
          subjectName: 'Tin học',
          gradeLevel: 6,
        },
      ],
    });
  });

  it('orders projected PL I documents deterministically by subject and grade', () => {
    const emptyContent = createContent([]);

    const result = projectSubjectGroupPlanPl1([
      createGroup('Tin học', 7, emptyContent),
      createGroup('Tiếng Anh', 7, emptyContent),
      createGroup('Tin học', 6, emptyContent),
    ]);

    expect(
      result.structuredContent?.documents.map((document) => [
        document.subjectName,
        document.gradeLevel,
      ]),
    ).toEqual([
      ['Tin học', 6],
      ['Tin học', 7],
      ['Tiếng Anh', 7],
    ]);
  });
});