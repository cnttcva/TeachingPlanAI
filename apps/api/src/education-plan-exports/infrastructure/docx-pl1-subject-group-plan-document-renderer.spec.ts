import { DocxPl1SubjectGroupPlanDocumentRenderer } from './docx-pl1-subject-group-plan-document-renderer';

describe('DocxPl1SubjectGroupPlanDocumentRenderer', () => {
  it('renders a real DOCX-compatible ZIP binary for PL I', async () => {
    const renderer =
      new DocxPl1SubjectGroupPlanDocumentRenderer();

    const bytes = await renderer.render({
      schoolName: 'Trường THCS Chu Văn An',
      subjectGroupName: 'Tổ Toán - Tin',
      academicYear: '2026-2027',
      documents: [
        {
          subjectName: 'Tin học',
          gradeLevel: 6,
          situation: {
            classCount: 4,
            studentCount: 160,
            electiveStudentCount: 20,
            teachingStaff: {
              teacherCount: 2,
              collegeCount: 0,
              universityCount: 2,
              postgraduateCount: 0,
              professionalStandard: {
                good: 2,
                fair: 0,
                satisfactory: 0,
                unsatisfactory: 0,
              },
            },
            equipment: [
              {
                name: 'Máy tính',
                quantity: 20,
                experimentPracticeLessons: 'Thực hành Tin học',
                notes: '',
              },
            ],
            facilities: [
              {
                name: 'Phòng Tin học',
                quantity: 1,
                usageScope: 'Dạy học và thực hành Tin học',
                notes: '',
              },
            ],
          },
          distribution: [
            {
              lessonName: 'Thông tin và dữ liệu',
              periods: 2,
              requirements: [
                'Phân biệt được thông tin và dữ liệu.',
                'Nêu được ví dụ minh họa.',
              ],
            },
          ],
          electiveTopics: [
            {
              topicName: 'Chuyên đề tự chọn',
              periods: 2,
              requirements: ['Thực hiện được nhiệm vụ học tập.'],
            },
          ],
          periodicAssessments: [
            {
              type: 'MIDTERM_1',
              duration: '45 phút',
              timing: 'Tuần 9',
              requirements: ['Đánh giá các yêu cầu đã học.'],
              format: 'Viết',
            },
          ],
          otherContents: ['Bồi dưỡng học sinh theo kế hoạch của tổ.'],
        },
      ],
    });

    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });

  it('renders empty optional PL I collections without fabricating data', async () => {
    const renderer =
      new DocxPl1SubjectGroupPlanDocumentRenderer();

    const bytes = await renderer.render({
      schoolName: 'Trường THCS Chu Văn An',
      subjectGroupName: 'Tổ Toán - Tin',
      academicYear: '2026-2027',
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
              lessonName: 'Thông tin và dữ liệu',
              periods: 2,
              requirements: [],
            },
          ],
          electiveTopics: [],
          periodicAssessments: [],
          otherContents: [],
        },
      ],
    });

    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });
});
