import { Buffer } from 'node:buffer';

import * as mammoth from 'mammoth';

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

  it('renders approved Digital Competency integrations as a supplementary section', async () => {
    const renderer = new DocxPl3EducationPlanDocumentRenderer();

    const bytes = await renderer.render({
      schoolName: 'Trường THCS Chu Văn An',
      subjectGroupName: '',
      teacherName: 'Giáo viên Development',
      subjectName: 'Tin học',
      className: '6',
      academicYear: '2026-2027',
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
      otherDuties: [],
      approvedDigitalIntegrations: [
        {
          distributionIndex: 0,
          lessonName: 'Bài 1. Tìm kiếm thông tin số',
          componentCode: '1.1',
          componentName: 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số',
          indicatorCodes: ['1.1.TC1a', '1.1.TC1b'],
          integrationSuggestion: 'Tích hợp thao tác tìm kiếm thông tin số.',
          learningActivity: 'Học sinh thực hành tìm kiếm theo nhiệm vụ.',
          studentDigitalAction: 'Nhập từ khóa và lọc kết quả.',
          productEvidence: 'Danh sách nguồn thông tin phù hợp.',
          assessmentSuggestion: 'Đánh giá từ khóa và nguồn được lựa chọn.',
          rationale: 'Phù hợp trực tiếp với yêu cầu của bài học.',
        },
      ],
      signingPlace: '',
      signingDateText: '',
    });

    const extracted = await mammoth.extractRawText({
      buffer: Buffer.from(bytes),
    });

    expect(extracted.value).toContain('NỘI DUNG TÍCH HỢP NĂNG LỰC SỐ ĐÃ ĐƯỢC GIÁO VIÊN DUYỆT');
    expect(extracted.value).toContain('STT 1 — Bài 1. Tìm kiếm thông tin số');
    expect(extracted.value).toContain('1.1.TC1a, 1.1.TC1b');
    expect(extracted.value).toContain('Tích hợp thao tác tìm kiếm thông tin số.');
  });
});
