import type {
  SubjectGroupPl1Document,
  SubjectGroupPl1PeriodicAssessmentType,
} from '@teaching-plan-ai/contracts';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

import type { EducationPlanDocumentRenderer } from '../application/education-plan-document-renderer-port';
import type { Pl1SubjectGroupPlanDocument } from '../application/pl1-subject-group-plan-document';

const FONT_FAMILY = 'Times New Roman';
const BODY_FONT_SIZE = 26;
const SMALL_FONT_SIZE = 24;
const TITLE_FONT_SIZE = 28;

type ParagraphAlignment =
  (typeof AlignmentType)[keyof typeof AlignmentType];

const noBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: {
    style: BorderStyle.NONE,
    size: 0,
    color: 'FFFFFF',
  },
  insideVertical: {
    style: BorderStyle.NONE,
    size: 0,
    color: 'FFFFFF',
  },
} as const;

function textRun(
  text: string,
  options: {
    readonly bold?: boolean | undefined;
    readonly italics?: boolean | undefined;
    readonly size?: number | undefined;
    readonly break?: number | undefined;
  } = {},
): TextRun {
  return new TextRun({
    text,
    font: FONT_FAMILY,
    size: options.size ?? BODY_FONT_SIZE,
    bold: options.bold ?? false,
    italics: options.italics ?? false,
    ...(options.break === undefined
      ? {}
      : { break: options.break }),
  });
}

function paragraph(
  text: string,
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean;
    readonly italics?: boolean;
    readonly size?: number;
    readonly before?: number;
    readonly after?: number;
  } = {},
): Paragraph {
  return new Paragraph({
    alignment: options.alignment ?? AlignmentType.LEFT,
    spacing: {
      before: options.before ?? 0,
      after: options.after ?? 0,
    },
    children: [
      textRun(text, {
        bold: options.bold,
        italics: options.italics,
        size: options.size,
      }),
    ],
  });
}

function multilineParagraph(
  lines: readonly string[],
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean;
    readonly italics?: boolean;
    readonly size?: number;
  } = {},
): Paragraph {
  const normalizedLines = lines.length > 0 ? lines : [''];
  const children: TextRun[] = [];

  normalizedLines.forEach((line, index) => {
    children.push(
      textRun(line, {
        bold: options.bold,
        italics: options.italics,
        size: options.size,
        break: index === 0 ? undefined : 1,
      }),
    );
  });

  return new Paragraph({
    alignment: options.alignment ?? AlignmentType.LEFT,
    spacing: {
      before: 0,
      after: 0,
    },
    children,
  });
}

function tableCell(
  lines: readonly string[],
  widthPercent: number,
  options: {
    readonly alignment?: ParagraphAlignment;
    readonly bold?: boolean;
    readonly italics?: boolean;
  } = {},
): TableCell {
  return new TableCell({
    width: {
      size: widthPercent,
      type: WidthType.PERCENTAGE,
    },
    verticalAlign: VerticalAlign.CENTER,
    margins: {
      top: 80,
      bottom: 80,
      left: 80,
      right: 80,
    },
    children: [
      multilineParagraph(lines, {
        alignment: options.alignment ?? AlignmentType.LEFT,
        bold: options.bold ?? false,
        italics: options.italics ?? false,
        size: SMALL_FONT_SIZE,
      }),
    ],
  });
}

function table(
  headers: readonly {
    readonly text: string;
    readonly width: number;
  }[],
  rows: readonly (readonly (readonly string[])[])[],
): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((header) =>
      tableCell([header.text], header.width, {
        alignment: AlignmentType.CENTER,
        bold: true,
      }),
    ),
  });

  const bodyRows =
    rows.length > 0
      ? rows.map(
          (row) =>
            new TableRow({
              children: row.map((value, index) => {
                const header = headers[index];

                if (header === undefined) {
                  throw new Error('PL I table row width mismatch.');
                }

                return tableCell(
                  value.length > 0 ? value : [''],
                  header.width,
                  {
                    alignment:
                      index === 0
                        ? AlignmentType.CENTER
                        : AlignmentType.LEFT,
                  },
                );
              }),
            }),
        )
      : [
          new TableRow({
            children: headers.map((header) =>
              tableCell([''], header.width),
            ),
          }),
        ];

  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...bodyRows],
  });
}

function formatNullableCount(value: number | null): string {
  return value === null ? '' : String(value);
}

function periodicAssessmentLabel(
  type: SubjectGroupPl1PeriodicAssessmentType,
): string {
  switch (type) {
    case 'MIDTERM_1':
      return 'Giữa Học kỳ 1';
    case 'FINAL_1':
      return 'Cuối Học kỳ 1';
    case 'MIDTERM_2':
      return 'Giữa Học kỳ 2';
    case 'FINAL_2':
      return 'Cuối Học kỳ 2';
  }
}

function createAdministrativeHeader(
  document: Pl1SubjectGroupPlanDocument,
): Table {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          tableCell(
            [
              `TRƯỜNG: ${document.schoolName.toUpperCase()}`,
              `TỔ: ${document.subjectGroupName.toUpperCase()}`,
            ],
            45,
            {
              alignment: AlignmentType.CENTER,
              bold: true,
            },
          ),
          tableCell(
            [
              'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
              'Độc lập - Tự do - Hạnh phúc',
            ],
            55,
            {
              alignment: AlignmentType.CENTER,
              bold: true,
            },
          ),
        ],
      }),
    ],
  });
}

function createEquipmentTable(
  document: SubjectGroupPl1Document,
): Table {
  return table(
    [
      { text: 'STT', width: 6 },
      { text: 'Thiết bị dạy học', width: 24 },
      { text: 'Số lượng', width: 10 },
      {
        text: 'Các bài thí nghiệm, thực hành',
        width: 40,
      },
      { text: 'Ghi chú', width: 20 },
    ],
    document.situation.equipment.map((item, index) => [
      [String(index + 1)],
      [item.name],
      [formatNullableCount(item.quantity)],
      [item.experimentPracticeLessons],
      [item.notes],
    ]),
  );
}

function createFacilityTable(
  document: SubjectGroupPl1Document,
): Table {
  return table(
    [
      { text: 'STT', width: 6 },
      {
        text: 'Tên phòng',
        width: 29,
      },
      { text: 'Số lượng', width: 10 },
      {
        text: 'Phạm vi và nội dung sử dụng',
        width: 35,
      },
      { text: 'Ghi chú', width: 20 },
    ],
    document.situation.facilities.map((item, index) => [
      [String(index + 1)],
      [item.name],
      [formatNullableCount(item.quantity)],
      [item.usageScope],
      [item.notes],
    ]),
  );
}

function createDistributionTable(
  document: SubjectGroupPl1Document,
): Table {
  return table(
    [
      { text: 'STT', width: 6 },
      { text: 'Bài học (1)', width: 34 },
      { text: 'Số tiết (2)', width: 10 },
      { text: 'Yêu cầu cần đạt (3)', width: 50 },
    ],
    document.distribution.map((item, index) => [
      [String(index + 1)],
      [item.lessonName],
      [String(item.periods)],
      item.requirements,
    ]),
  );
}

function createElectiveTopicTable(
  document: SubjectGroupPl1Document,
): Table {
  return table(
    [
      { text: 'STT', width: 6 },
      { text: 'Chuyên đề (1)', width: 34 },
      { text: 'Số tiết (2)', width: 10 },
      { text: 'Yêu cầu cần đạt (3)', width: 50 },
    ],
    document.electiveTopics.map((item, index) => [
      [String(index + 1)],
      [item.topicName],
      [String(item.periods)],
      item.requirements,
    ]),
  );
}

function createPeriodicAssessmentTable(
  document: SubjectGroupPl1Document,
): Table {
  const rows: readonly SubjectGroupPl1PeriodicAssessmentType[] = [
    'MIDTERM_1',
    'FINAL_1',
    'MIDTERM_2',
    'FINAL_2',
  ];

  return table(
    [
      { text: 'Bài kiểm tra, đánh giá', width: 18 },
      { text: 'Thời gian (1)', width: 16 },
      { text: 'Thời điểm (2)', width: 20 },
      { text: 'Yêu cầu cần đạt (3)', width: 31 },
      { text: 'Hình thức (4)', width: 15 },
    ],
    rows.map((type) => {
      const item = document.periodicAssessments.find(
        (candidate) => candidate.type === type,
      );

      return [
        [periodicAssessmentLabel(type)],
        [item?.duration ?? ''],
        [item?.timing ?? ''],
        item?.requirements ?? [],
        [item?.format ?? ''],
      ];
    }),
  );
}

function createSignatureTable(): Table {
  return new Table({
    width: {
      size: 100,
      type: WidthType.PERCENTAGE,
    },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          tableCell(
            ['TỔ TRƯỞNG', '(Ký và ghi rõ họ tên)'],
            50,
            {
              alignment: AlignmentType.CENTER,
              bold: true,
            },
          ),
          tableCell(
            [
              '....., ngày ..... tháng ..... năm 20.....',
              'HIỆU TRƯỞNG',
              '(Ký và ghi rõ họ tên)',
            ],
            50,
            {
              alignment: AlignmentType.CENTER,
              bold: true,
            },
          ),
        ],
      }),
    ],
  });
}

function createSectionChildren(
  exportDocument: Pl1SubjectGroupPlanDocument,
  planDocument: SubjectGroupPl1Document,
): readonly (Paragraph | Table)[] {
  const staff = planDocument.situation.teachingStaff;
  const standard = staff.professionalStandard;
  const otherContentParagraphs =
    planDocument.otherContents.length > 0
      ? planDocument.otherContents.map((value, index) =>
          paragraph(`${index + 1}. ${value}`),
        )
      : [paragraph('')];

  return [
    paragraph('Phụ lục I', {
      alignment: AlignmentType.CENTER,
      bold: true,
      size: TITLE_FONT_SIZE,
    }),
    paragraph(
      'KHUNG KẾ HOẠCH DẠY HỌC MÔN HỌC CỦA TỔ CHUYÊN MÔN',
      {
        alignment: AlignmentType.CENTER,
        bold: true,
        size: TITLE_FONT_SIZE,
        after: 140,
      },
    ),
    paragraph(
      '(Kèm theo Công văn số 5512/BGDĐT-GDTrH ngày 18 tháng 12 năm 2020 của Bộ GDĐT)',
      {
        alignment: AlignmentType.CENTER,
        italics: true,
        after: 140,
      },
    ),
    createAdministrativeHeader(exportDocument),
    paragraph('KẾ HOẠCH DẠY HỌC CỦA TỔ CHUYÊN MÔN', {
      alignment: AlignmentType.CENTER,
      bold: true,
      size: TITLE_FONT_SIZE,
      before: 180,
      after: 60,
    }),
    paragraph(
      `MÔN HỌC/HOẠT ĐỘNG GIÁO DỤC: ${planDocument.subjectName.toUpperCase()}, KHỐI LỚP: ${planDocument.gradeLevel}`,
      {
        alignment: AlignmentType.CENTER,
        bold: true,
      },
    ),
    paragraph(`(Năm học ${exportDocument.academicYear})`, {
      alignment: AlignmentType.CENTER,
      bold: true,
      after: 180,
    }),
    paragraph('I. ĐẶC ĐIỂM TÌNH HÌNH', {
      bold: true,
      before: 100,
      after: 80,
    }),
    paragraph(
      `1. Số lớp: ${formatNullableCount(planDocument.situation.classCount)}; ` +
        `Số học sinh: ${formatNullableCount(planDocument.situation.studentCount)}; ` +
        `Số học sinh học chuyên đề lựa chọn (nếu có): ${formatNullableCount(
          planDocument.situation.electiveStudentCount,
        )}`,
      {
        after: 80,
      },
    ),
    paragraph(
      `2. Tình hình đội ngũ: Số giáo viên: ${formatNullableCount(staff.teacherCount)}; ` +
        `Trình độ đào tạo: Cao đẳng: ${formatNullableCount(staff.collegeCount)}; ` +
        `Đại học: ${formatNullableCount(staff.universityCount)}; ` +
        `Trên đại học: ${formatNullableCount(staff.postgraduateCount)}.`,
      {
        after: 40,
      },
    ),
    paragraph(
      `Mức đạt chuẩn nghề nghiệp giáo viên: Tốt: ${formatNullableCount(standard.good)}; ` +
        `Khá: ${formatNullableCount(standard.fair)}; ` +
        `Đạt: ${formatNullableCount(standard.satisfactory)}; ` +
        `Chưa đạt: ${formatNullableCount(standard.unsatisfactory)}.`,
      {
        after: 100,
      },
    ),
    paragraph(
      '3. Thiết bị dạy học: (Trình bày cụ thể các thiết bị dạy học có thể sử dụng để tổ chức dạy học môn học/hoạt động giáo dục)',
      {
        bold: true,
        before: 80,
        after: 60,
      },
    ),
    createEquipmentTable(planDocument),
    paragraph(
      '4. Phòng học bộ môn/phòng thí nghiệm/phòng đa năng/sân chơi, bãi tập (Trình bày cụ thể các phòng có thể sử dụng để tổ chức dạy học môn học/hoạt động giáo dục)',
      {
        bold: true,
        before: 120,
        after: 60,
      },
    ),
    createFacilityTable(planDocument),
    paragraph('II. KẾ HOẠCH DẠY HỌC', {
      bold: true,
      before: 160,
      after: 80,
    }),
    paragraph('1. Phân phối chương trình', {
      bold: true,
      after: 60,
    }),
    createDistributionTable(planDocument),
    paragraph('2. Chuyên đề lựa chọn (đối với cấp trung học phổ thông)', {
      bold: true,
      before: 120,
      after: 60,
    }),
    createElectiveTopicTable(planDocument),
    paragraph('3. Kiểm tra, đánh giá định kỳ', {
      bold: true,
      before: 120,
      after: 60,
    }),
    createPeriodicAssessmentTable(planDocument),
    paragraph('III. CÁC NỘI DUNG KHÁC (NẾU CÓ):', {
      bold: true,
      before: 160,
      after: 80,
    }),
    ...otherContentParagraphs,
    paragraph('', {
      after: 160,
    }),
    createSignatureTable(),
  ];
}

export class DocxPl1SubjectGroupPlanDocumentRenderer
  implements EducationPlanDocumentRenderer<Pl1SubjectGroupPlanDocument>
{
  async render(
    document: Pl1SubjectGroupPlanDocument,
  ): Promise<Uint8Array> {
    const wordDocument = new Document({
      sections: document.documents.map((planDocument) => ({
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children: [...createSectionChildren(document, planDocument)],
      })),
    });

    const buffer = await Packer.toBuffer(wordDocument);

    return new Uint8Array(buffer);
  }
}
