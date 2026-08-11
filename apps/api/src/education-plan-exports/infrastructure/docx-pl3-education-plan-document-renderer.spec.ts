import { DocxPl3EducationPlanDocumentRenderer } from './docx-pl3-education-plan-document-renderer';

describe('DocxPl3EducationPlanDocumentRenderer', () => {
  it('renders a real DOCX-compatible ZIP binary for the PL III model', async () => {
    const renderer = new DocxPl3EducationPlanDocumentRenderer();

    const bytes = await renderer.render({
      schoolName: 'Trường THCS Chu Văn An',
      subjectGroupName: 'Tổ Toán - Tin',
      teacherName: 'Giáo viên Development',
      subjectName: 'Tin học',
      className: '6',
      academicYear: '2026 - 2027',
      distribution: [
        {
          lessonName: 'Bài 1. Tìm kiếm thông tin số',
          periods: 2,
          timing: 'Tuần 1',
          teachingEquipment: 'Máy tính kết nối Internet',
          teachingLocation: 'Phòng học',
        },
      ],
      electiveTopics: [],
      otherDuties: ['Bồi dưỡng học sinh giỏi'],
      approvedDigitalIntegrations: [],
      signingPlace: 'Ea Kar',
      signingDateText: 'ngày ... tháng ... năm 2026',
    });

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.byteLength).toBeGreaterThan(1000);
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });
});
